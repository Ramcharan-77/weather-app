/* =========================================================
   OPEN-METEO FREE KEYLESS WEATHER API
   ========================================================= */
async function fetchWeatherByCity(cityName) {
  // 1. Convert city name to latitude & longitude
  const geoRes = await fetch(
    `https://open-meteo.com{encodeURIComponent(cityName)}&count=1&language=en&format=json`
  );
  const geoData = await geoRes.json();

  if (!geoData.results || geoData.results.length === 0) {
    throw new Error(`City "${cityName}" not found. Try another spelling.`);
  }

  const place = geoData.results;

  // 2. Fetch live weather + 7-day forecast using coordinates
  const weatherRes = await fetch(
    `https://open-meteo.com{place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`
  );
  const weatherData = await weatherRes.json();

  return {
    city: `${place.name}, ${place.country}`,
    current: weatherData.current,
    daily: weatherData.daily
  };
}

// Convert Open-Meteo WMO weather codes into readable labels
function getWeatherDescription(code) {
  const codes = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Foggy",
    51: "Light Drizzle",
    61: "Light Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    80: "Rain Showers",
    95: "Thunderstorm"
  };
  return codes[code] || "Moderate Weather";
}
