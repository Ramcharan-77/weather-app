const currentBox = document.getElementById("current-weather-box");
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");

async function loadCityWeather(cityName) {
  currentBox.innerHTML = `<div class="day-card">Loading live weather for ${cityName}...</div>`;
  try {
    const data = await fetchWeatherByCity(cityName);
    const c = data.current;

    currentBox.innerHTML = `
      <div class="hero-card">
        <div>
          <h2>${data.city}</h2>
          <p style="font-size: 1.1rem; margin: 6px 0;">${getWeatherDescription(c.weather_code)}</p>
          <p>Feels like ${c.apparent_temperature}°C • Humidity ${c.relative_humidity_2m}% • Wind ${c.wind_speed_10m} km/h</p>
          <button class="pill" style="margin-top: 12px; color: var(--text);" onclick="saveFavoriteCity('${cityName}')">+ Save City</button>
        </div>
        <div class="temp-big">${Math.round(c.temperature_2m)}°C</div>
      </div>
    `;

    // Trigger Person B's 7-day forecast renderer
    renderForecast(data.daily);
  } catch (err) {
    currentBox.innerHTML = `<div class="day-card" style="color: #dc2626;">${err.message}</div>`;
  }
}

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const query = cityInput.value.trim();
  if (query) loadCityWeather(query);
});

// Load Hyderabad by default when opening the app
loadCityWeather("Hyderabad");
