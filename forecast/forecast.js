const forecastGrid = document.getElementById("forecast-grid");
const savedCitiesBox = document.getElementById("saved-cities");
const recentSearchesBox = document.getElementById("recent-searches");
const highlightsGrid = document.getElementById("highlights-grid");
const hourlyGrid = document.getElementById("hourly-grid");

function clearForecast() {
  forecastGrid.innerHTML = "";
  highlightsGrid.innerHTML = "";
  hourlyGrid.innerHTML = "";
}

function renderDataSkeletons() {
  forecastGrid.innerHTML = Array.from({ length: 7 })
    .map(
      () =>
        '<div class="day-card skeleton-card" aria-hidden="true">' +
        '<span class="skeleton-line" style="width: 45%;"></span>' +
        '<span class="skeleton-line" style="width: 56%; height: 26px;"></span>' +
        '<span class="skeleton-line" style="width: 80%;"></span>' +
        '<span class="skeleton-line" style="width: 55%;"></span>' +
        "</div>"
    )
    .join("");

  highlightsGrid.innerHTML = Array.from({ length: 6 })
    .map(
      () =>
        '<div class="feature-card skeleton-card" aria-hidden="true">' +
        '<span class="skeleton-line" style="width: 36px; height: 36px; border-radius: 10px;"></span>' +
        '<span class="skeleton-line" style="width: 80%;"></span>' +
        "</div>"
    )
    .join("");

  hourlyGrid.innerHTML = Array.from({ length: 6 })
    .map(
      () =>
        '<div class="hour-card skeleton-card" aria-hidden="true">' +
        '<span class="skeleton-line" style="width: 50%;"></span>' +
        '<span class="skeleton-line" style="width: 65%; height: 24px;"></span>' +
        "</div>"
    )
    .join("");
}

function formatSunTime(value) {
  if (typeof value !== "string") {
    return "--";
  }
  return value.slice(11, 16) || "--";
}

function getUvLabel(value) {
  if (!Number.isFinite(value)) {
    return "";
  }
  if (value < 3) return "Low";
  if (value < 6) return "Moderate";
  if (value < 8) return "High";
  if (value < 11) return "Very High";
  return "Extreme";
}

function featureCard(code, label, value) {
  return (
    '<article class="feature-card">' +
    '<span class="feature-icon">' + code + "</span>" +
    "<div>" +
    '<span class="feature-label">' + label + "</span>" +
    '<strong class="feature-value">' + escapeHtml(value) + "</strong>" +
    "</div>" +
    "</article>"
  );
}

function renderHighlights(daily, current) {
  if (!daily || !Array.isArray(daily.time) || !current) {
    highlightsGrid.innerHTML = "";
    return;
  }

  const todayStr = current && current.time ? current.time.slice(0, 10) : daily.time[0];
  const foundIndex = daily.time.indexOf(todayStr);
  const index = foundIndex >= 0 ? foundIndex : 0;
  const sunrise = daily.sunrise ? daily.sunrise[index] : null;
  const sunset = daily.sunset ? daily.sunset[index] : null;
  const uv = daily.uv_index_max ? daily.uv_index_max[index] : null;
  const rain = daily.precipitation_probability_max ? daily.precipitation_probability_max[index] : null;

  const cards = [
    featureCard("SR", "Sunrise", formatSunTime(sunrise)),
    featureCard("SS", "Sunset", formatSunTime(sunset)),
    featureCard("UV", "UV Index", Number.isFinite(uv) ? Math.round(uv) + " · " + getUvLabel(uv) : "--"),
    featureCard("RA", "Rain Chance", Number.isFinite(rain) ? Math.round(rain) + "%" : "--"),
    featureCard("PR", "Pressure", metric(current.pressure_msl, " hPa")),
    featureCard("WG", "Wind Gusts", metric(current.wind_gusts_10m, " km/h"))
  ];

  highlightsGrid.innerHTML = cards.join("");
}

function renderHourly(hourly, currentTime) {
  if (!hourly || !Array.isArray(hourly.time)) {
    hourlyGrid.innerHTML = "";
    return;
  }

  const start = typeof currentTime === "string" ? currentTime.slice(0, 13) + ":00" : "";
  const indices = hourly.time
    .map((_, idx) => idx)
    .filter((idx) => !start || hourly.time[idx] >= start)
    .slice(0, 12);

  hourlyGrid.innerHTML = indices
    .map((idx, position) => {
      const time = hourly.time[idx];
      const label = position === 0 ? "Now" : time.slice(11, 16);
      const code = hourly.weather_code[idx];
      const rainValue = hourly.precipitation_probability ? hourly.precipitation_probability[idx] : null;
      const rain = Number.isFinite(rainValue) ? Math.round(rainValue) + "%" : "--";

      return (
        '<article class="hour-card">' +
        '<span class="hour-time">' + escapeHtml(label) + "</span>" +
        getWeatherIcon(code) +
        '<strong class="hour-temp">' + formatTemp(hourly.temperature_2m[idx]) + "</strong>" +
        '<span class="hour-rain">Rain ' + escapeHtml(rain) + "</span>" +
        "</article>"
      );
    })
    .join("");
}

function renderForecast(daily, currentTime) {
  if (!daily || !Array.isArray(daily.time)) {
    forecastGrid.innerHTML = "";
    return;
  }

  const todayStr = typeof currentTime === "string" ? currentTime.slice(0, 10) : null;
  const indices = daily.time
    .map((_, idx) => idx)
    .filter((idx) => !todayStr || daily.time[idx] >= todayStr)
    .slice(0, 7);

  forecastGrid.innerHTML = indices
    .map((idx, position) => {
      const dateStr = daily.time[idx];
      const date = new Date(dateStr + "T00:00:00");
      const isToday = todayStr ? dateStr === todayStr : position === 0;
      const dayName = isToday ? "Today" : date.toLocaleDateString("en-US", { weekday: "short" });
      const code = daily.weather_code[idx];
      const desc = getWeatherDescription(code);
      const rainValue = daily.precipitation_probability_max ? daily.precipitation_probability_max[idx] : null;
      const rain = Number.isFinite(rainValue) ? Math.round(rainValue) + "%" : "--";

      return (
        '<article class="day-card' + (isToday ? " is-today" : "") + '">' +
        '<span class="day-name">' + dayName + "</span>" +
        getWeatherIcon(code) +
        '<span class="day-desc">' + escapeHtml(desc) + "</span>" +
        '<span class="day-rain">Rain ' + escapeHtml(rain) + "</span>" +
        '<div class="day-temps">' +
        '<span class="temp-max">' + formatTemp(daily.temperature_2m_max[idx]) + "</span>" +
        '<span class="temp-min">' + formatTemp(daily.temperature_2m_min[idx]) + "</span>" +
        "</div>" +
        "</article>"
      );
    })
    .join("");
}

function renderSavedCities() {
  const cities = getSavedCities();
  savedCitiesBox.innerHTML = cities.length
    ? cities
        .map(
          (city) =>
            '<button type="button" class="pill" data-city="' + escapeHtml(city) + '">' + escapeHtml(city) + "</button>"
        )
        .join("")
    : '<span class="empty-hint">No saved cities yet.</span>';
}

function renderRecentSearches() {
  const history = getSearchHistory();
  recentSearchesBox.innerHTML = history.length
    ? history
        .map(
          (city) =>
            '<button type="button" class="pill pill-small" data-city="' + escapeHtml(city) + '">' + escapeHtml(city) + "</button>"
        )
        .join("")
    : '<span class="empty-hint">No recent searches yet.</span>';
}

savedCitiesBox.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-city]");
  if (btn && typeof loadCityWeather === "function") {
    loadCityWeather(btn.dataset.city, false, true);
  }
});

recentSearchesBox.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-city]");
  if (btn && typeof loadCityWeather === "function") {
    loadCityWeather(btn.dataset.city, false, true);
  }
});

renderSavedCities();
renderRecentSearches();
