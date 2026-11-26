const forecastGrid = document.getElementById("forecast-grid");
const savedCitiesBox = document.getElementById("saved-cities");
const SAVED_KEY = "weather_saved_cities";

function renderForecast(daily) {
  forecastGrid.innerHTML = daily.time
    .map((dateStr, idx) => {
      const dayName = new Date(dateStr).toLocaleDateString("en-US", { weekday: "short" });
      return `
        <div class="day-card">
          <strong>${dayName}</strong>
          <p style="font-size: 0.8rem; color: var(--muted); margin: 6px 0;">${getWeatherDescription(daily.weather_code[idx])}</p>
          <p><strong>${Math.round(daily.temperature_2m_max[idx])}°</strong> / ${Math.round(daily.temperature_2m_min[idx])}°</p>
        </div>
      `;
    })
    .join("");
}

function saveFavoriteCity(city) {
  const list = JSON.parse(localStorage.getItem(SAVED_KEY) || '["Hyderabad", "Bengaluru", "Mumbai"]');
  if (!list.includes(city)) {
    list.push(city);
    localStorage.setItem(SAVED_KEY, JSON.stringify(list));
    renderSavedCities();
  }
}

function renderSavedCities() {
  const list = JSON.parse(localStorage.getItem(SAVED_KEY) || '["Hyderabad", "Bengaluru", "Mumbai"]');
  savedCitiesBox.innerHTML = list
    .map((city) => `<button class="pill" onclick="loadCityWeather('${city}')">${city}</button>`)
    .join("");
}

renderSavedCities();
