const currentBox = document.getElementById("current-weather-box");
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");

let activeCity = "Hyderabad";

function renderCurrentCard(data, saveLabel) {
  const c = data.current;
  const updatedTime = new Date(c.time).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });

  currentBox.innerHTML = `
    <div class="hero-card">
      <div>
        <span style="background: rgba(255,255,255,0.2); padding: 3px 10px; border-radius: 999px; font-size: 0.8rem;">
          Live Reading • Updated ${updatedTime}
        </span>
        <h2 style="margin-top: 8px;">${data.city}</h2>
        <p style="font-size: 1.1rem; margin: 6px 0;">${getWeatherDescription(c.weather_code)}</p>
        <p>Feels like ${c.apparent_temperature}°C • Humidity ${c.relative_humidity_2m}% • Wind ${c.wind_speed_10m} km/h</p>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px;">
          ${saveLabel ? `<button class="pill" style="color: var(--text);" onclick="saveFavoriteCity('${saveLabel}')">+ Save City</button>` : ""}
          <button class="pill" style="color: var(--text);" onclick="detectMyLocation()">Use My GPS</button>
        </div>
      </div>
      <div class="temp-big">${Math.round(c.temperature_2m)}°C</div>
    </div>
  `;

  if (typeof renderForecast === "function") {
    renderForecast(data.daily);
  }
}

async function loadCityWeather(cityName) {
  activeCity = cityName;
  currentBox.innerHTML = `<div class="day-card">Loading live weather for ${cityName}...</div>`;
  try {
    const data = await fetchWeatherByCity(cityName);
    renderCurrentCard(data, cityName);
  } catch (err) {
    currentBox.innerHTML = `<div class="day-card" style="color: #dc2626;">${err.message}</div>`;
  }
}

function detectMyLocation() {
  if (!navigator.geolocation) {
    alert("Geolocation is not supported by your browser.");
    return;
  }
  currentBox.innerHTML = `<div class="day-card">Detecting your exact GPS location...</div>`;
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const data = await fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
        renderCurrentCard(data, null);
      } catch (err) {
        currentBox.innerHTML = `<div class="day-card" style="color: #dc2626;">${err.message}</div>`;
      }
    },
    () => {
      currentBox.innerHTML = `<div class="day-card" style="color: #dc2626;">Location permission denied.</div>`;
    }
  );
}

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const query = cityInput.value.trim();
  if (query) loadCityWeather(query);
});

// Load default city on open & auto-refresh every 5 minutes
loadCityWeather(activeCity);
setInterval(() => loadCityWeather(activeCity), 5 * 60 * 1000);
