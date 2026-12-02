window.weatherState = window.weatherState || {
  celsius: true,
  lastWeatherData: null,
  lastSaveLabel: null
};

const CURRENT_FIELDS = "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,is_day,precipitation";
const DAILY_FIELDS = "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max";
const HOURLY_FIELDS = "temperature_2m,weather_code,precipitation_probability";

function readLocal(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    return false;
  }
  return true;
}

function buildForecastUrl(lat, lon) {
  const weatherUrl = new URL("https://api.open-meteo.com/v1/forecast");
  weatherUrl.searchParams.set("latitude", lat);
  weatherUrl.searchParams.set("longitude", lon);
  weatherUrl.searchParams.set("current", CURRENT_FIELDS);
  weatherUrl.searchParams.set("daily", DAILY_FIELDS);
  weatherUrl.searchParams.set("hourly", HOURLY_FIELDS);
  weatherUrl.searchParams.set("forecast_days", "8");
  weatherUrl.searchParams.set("timezone", "auto");
  return weatherUrl.toString();
}

function parseWeatherData(weatherData, city) {
  if (!weatherData.current || !weatherData.daily || !weatherData.hourly) {
    throw new Error("Weather data is unavailable right now.");
  }

  return {
    city: city,
    current: weatherData.current,
    daily: weatherData.daily,
    hourly: weatherData.hourly
  };
}

async function fetchWeatherByCity(cityName) {
  const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
  geoUrl.searchParams.set("name", cityName);
  geoUrl.searchParams.set("count", "1");
  geoUrl.searchParams.set("language", "en");

  const geoRes = await fetch(geoUrl.toString());
  if (!geoRes.ok) {
    throw new Error("Location server error: " + geoRes.status);
  }

  const geoData = await geoRes.json();
  const place = geoData.results && geoData.results[0];
  if (!place) {
    throw new Error("City \"" + cityName + "\" not found. Try another spelling.");
  }

  const weatherRes = await fetch(buildForecastUrl(place.latitude, place.longitude));
  if (!weatherRes.ok) {
    throw new Error("Weather server error: " + weatherRes.status);
  }

  const weatherData = await weatherRes.json();
  return parseWeatherData(weatherData, place.name + ", " + (place.country || ""));
}

async function fetchWeatherByCoords(lat, lon, label) {
  const weatherRes = await fetch(buildForecastUrl(lat, lon));
  if (!weatherRes.ok) {
    throw new Error("Weather server error: " + weatherRes.status);
  }

  const weatherData = await weatherRes.json();
  return parseWeatherData(
    weatherData,
    label || "My GPS Location (" + lat.toFixed(2) + "°, " + lon.toFixed(2) + "°)"
  );
}

async function fetchCitySuggestions(query) {
  const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
  geoUrl.searchParams.set("name", query);
  geoUrl.searchParams.set("count", "5");
  geoUrl.searchParams.set("language", "en");

  const geoRes = await fetch(geoUrl.toString());
  if (!geoRes.ok) {
    throw new Error("Location server error: " + geoRes.status);
  }

  const geoData = await geoRes.json();
  return (geoData.results || [])
    .filter((place) => Number.isFinite(place.latitude) && Number.isFinite(place.longitude))
    .map((place) => ({
      label: [place.name, place.admin1, place.country].filter(Boolean).join(", "),
      value: place.name,
      lat: place.latitude,
      lon: place.longitude
    }));
}

function getWindDirection(degrees) {
  if (typeof degrees !== "number" || !Number.isFinite(degrees)) {
    return "";
  }
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[Math.round(degrees / 45) % 8];
}

function getWeatherDescription(code) {
  const codes = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Rime Fog",
    51: "Light Drizzle",
    53: "Moderate Drizzle",
    55: "Dense Drizzle",
    56: "Freezing Drizzle",
    57: "Dense Freezing Drizzle",
    61: "Light Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    66: "Freezing Rain",
    67: "Heavy Freezing Rain",
    71: "Light Snow",
    73: "Moderate Snow",
    75: "Heavy Snow",
    77: "Snow Grains",
    80: "Rain Showers",
    81: "Moderate Showers",
    82: "Violent Showers",
    85: "Snow Showers",
    86: "Heavy Snow Showers",
    95: "Thunderstorm",
    96: "Thunderstorm with Hail",
    99: "Severe Hailstorm"
  };
  return codes[code] || "Unknown Conditions";
}

function getWeatherIcon(code) {
  const cloud = '<path d="M18 46h28a9 9 0 0 0 0-18h-.8A14.5 14.5 0 0 0 16.8 32 7.6 7.6 0 0 0 18 46Z"/>';
  const sun = '<circle cx="32" cy="32" r="11"/><path d="M32 8v6M32 50v6M8 32h6M50 32h6M15 15l4.3 4.3M44.7 44.7 49 49M49 15l-4.3 4.3M19.3 44.7 15 49"/>';
  const sunCloud = '<circle cx="24" cy="22" r="8"/><path d="M24 6v4M8 22h4M12.7 10.7 15.5 13.5M35.3 10.7 32.5 13.5"/><path d="M20 48h24a8.5 8.5 0 0 0 0-17h-1.4A13.5 13.5 0 0 0 16.7 34 7.5 7.5 0 0 0 20 48Z"/>';
  const rain = '<path d="M23 52l-2 5M33 52l-2 5M43 52l-2 5"/>';
  const drizzle = '<path d="M24 52l-1.5 4M34 52l-1.5 4M44 52l-1.5 4"/>';
  const snow = '<path d="M23 50v8M19.6 52l6.8 4M26.4 52l-6.8 4"/><path d="M41 50v8M37.6 52l6.8 4M44.4 52l-6.8 4"/>';
  const fog = '<path d="M18 52h28M22 58h20"/>';
  const bolt = '<path d="M34 42l-7 12h7l-2 8 9-12h-6l3-8z" fill="currentColor" stroke="none"/>';

  let inner = cloud;
  if (code === 0) {
    inner = sun;
  } else if (code === 1 || code === 2) {
    inner = sunCloud;
  } else if (code === 45 || code === 48) {
    inner = '<g transform="translate(0,-4)">' + cloud + "</g>" + fog;
  } else if ([51, 53, 55, 56, 57].includes(code)) {
    inner = cloud + drizzle;
  } else if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    inner = cloud + rain;
  } else if ([71, 73, 75, 77, 85, 86].includes(code)) {
    inner = cloud + snow;
  } else if ([95, 96, 99].includes(code)) {
    inner = '<g transform="translate(0,-6)">' + cloud + "</g>" + bolt;
  }

  return '<svg class="weather-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTemp(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "--°" + (window.weatherState.celsius ? "C" : "F");
  }
  const converted = window.weatherState.celsius ? value : (value * 9) / 5 + 32;
  return Math.round(converted) + "°" + (window.weatherState.celsius ? "C" : "F");
}

function getSavedCities() {
  const defaults = ["Hyderabad", "Bengaluru", "Mumbai"];
  try {
    const parsed = JSON.parse(readLocal("weather_saved_cities"));
    return Array.isArray(parsed) ? parsed : defaults;
  } catch {
    return defaults;
  }
}

function isFavoriteCity(city) {
  return getSavedCities().some((item) => item.toLowerCase() === String(city).toLowerCase());
}

function saveFavoriteCity(city) {
  const list = getSavedCities();
  if (!isFavoriteCity(city)) {
    list.push(city);
    writeLocal("weather_saved_cities", JSON.stringify(list));
    if (typeof renderSavedCities === "function") {
      renderSavedCities();
    }
  }
}

function toggleFavoriteCity(city) {
  if (!isFavoriteCity(city)) {
    saveFavoriteCity(city);
    return true;
  }

  const list = getSavedCities().filter(
    (item) => item.toLowerCase() !== String(city).toLowerCase()
  );
  writeLocal("weather_saved_cities", JSON.stringify(list));
  if (typeof renderSavedCities === "function") {
    renderSavedCities();
  }
  return false;
}

function getSearchHistory() {
  try {
    const parsed = JSON.parse(readLocal("weather_search_history"));
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function addSearchHistory(city) {
  const list = getSearchHistory().filter(
    (item) => item.toLowerCase() !== String(city).toLowerCase()
  );
  list.unshift(city);
  writeLocal("weather_search_history", JSON.stringify(list.slice(0, 5)));
}

function clearSearchHistory() {
  writeLocal("weather_search_history", JSON.stringify([]));
  if (typeof renderRecentSearches === "function") {
    renderRecentSearches();
  }
}
