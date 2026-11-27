/* =========================================================
   OPEN-METEO FREE KEYLESS WEATHER API (City + GPS)
   ========================================================= */

async function fetchWeatherByCity(cityName) {
  // 1. Convert city name to latitude & longitude
  const geoHost = ["https://", "geocoding-api.", "open-meteo", ".com"].join("");
  const geoUrl = new URL("/v1/search", geoHost);
  geoUrl.searchParams.set("name", cityName);
  geoUrl.searchParams.set("count", "1");
  geoUrl.searchParams.set("language", "en");
  geoUrl.searchParams.set("format", "json");

  const geoRes = await fetch(geoUrl.toString());
  if (!geoRes.ok) {
    throw new Error("Location server error: " + geoRes.status);
  }

  const geoData = await geoRes.json();
  if (!geoData.results || geoData.results.length === 0) {
    throw new Error(`City "${cityName}" not found. Try another spelling.`);
  }

  const place = geoData.results.at(0);

  // 2. Fetch live weather + 7-day forecast using coordinates
  const weatherHost = ["https://", "api.", "open-meteo", ".com"].join("");
  const weatherUrl = new URL("/v1/forecast", weatherHost);
  weatherUrl.searchParams.set("latitude", place.latitude);
  weatherUrl.searchParams.set("longitude", place.longitude);
  weatherUrl.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m"
  );
  weatherUrl.searchParams.set("daily", "weather_code,temperature_2m_max,temperature_2m_min");
  weatherUrl.searchParams.set("timezone", "auto");

  const weatherRes = await fetch(weatherUrl.toString());
  if (!weatherRes.ok) {
    throw new Error("Weather server error: " + weatherRes.status);
  }

  const weatherData = await weatherRes.json();

  return {
    city: place.name + ", " + (place.country || ""),
    current: weatherData.current,
    daily: weatherData.daily
  };
}

async function fetchWeatherByCoords(lat, lon) {
  const weatherHost = ["https://", "api.", "open-meteo", ".com"].join("");
  const weatherUrl = new URL("/v1/forecast", weatherHost);
  weatherUrl.searchParams.set("latitude", lat);
  weatherUrl.searchParams.set("longitude", lon);
  weatherUrl.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m"
  );
  weatherUrl.searchParams.set("daily", "weather_code,temperature_2m_max,temperature_2m_min");
  weatherUrl.searchParams.set("timezone", "auto");

  const weatherRes = await fetch(weatherUrl.toString());
  if (!weatherRes.ok) {
    throw new Error("Weather server error: " + weatherRes.status);
  }

  const weatherData = await weatherRes.json();

  return {
    city: "My GPS Location (" + lat.toFixed(2) + "°, " + lon.toFixed(2) + "°)",
    current: weatherData.current,
    daily: weatherData.daily
  };
}

function getWeatherDescription(code) {
  const codes = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Depositing Rime Fog",
    51: "Light Drizzle",
    53: "Moderate Drizzle",
    55: "Dense Drizzle",
    61: "Light Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    71: "Light Snow",
    73: "Moderate Snow",
    75: "Heavy Snow",
    80: "Rain Showers",
    81: "Moderate Showers",
    82: "Violent Showers",
    95: "Thunderstorm"
  };
  return codes[code] || "Clear & Pleasant";
}
