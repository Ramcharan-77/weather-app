const forecastGrid = document.getElementById("forecast-grid");
const savedCitiesBox = document.getElementById("saved-cities");
const SAVED_KEY = "weather_saved_cities";

function renderForecast(daily) {
  forecastGrid.innerHTML = daily.time
    .map((dateStr, idx) => {
      const dayName = new Date(dateStr).toLocaleDateString("en-US", { weekday: "short" });
      const desc = getWeatherDescription(daily.weather_code.at(idx));
      const maxTemp = Math.round(daily.temperature_2m_max.at(idx));
      const minTemp = Math.round(daily.temperature_2m_min.at(idx));

      return `
        <div class="day-card">
          <strong>${dayName}</strong>
          <p style="font-size: 0.8rem; color: var(--muted); margin: 6px 0;">${desc}</p>
          <p><strong>${maxTemp}°</strong> / ${minTemp}°</p>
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
