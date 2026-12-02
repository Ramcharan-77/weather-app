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
        '<div class="feature-top">' +
        '<span class="skeleton-line" style="width: 38px; height: 38px; border-radius: 12px;"></span>' +
        '<span class="skeleton-line" style="width: 50%;"></span>' +
        "</div>" +
        '<span class="skeleton-line" style="width: 60%; height: 24px;"></span>' +
        '<span class="skeleton-line" style="width: 85%;"></span>' +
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

function getUvAdvice(value) {
  if (!Number.isFinite(value)) return "UV data unavailable";
  if (value < 3) return "Low protection needed";
  if (value < 6) return "Use sun protection";
  if (value < 8) return "Seek shade around midday";
  if (value < 11) return "Avoid prolonged sun exposure";
  return "Stay indoors during peak hours";
}

function getRainAdvice(value) {
  if (!Number.isFinite(value)) return "Rain data unavailable";
  if (value < 20) return "Mostly dry conditions";
  if (value < 50) return "A passing shower is possible";
  if (value < 75) return "Keep an umbrella nearby";
  return "Rain is likely today";
}

function formatDaylight(sunrise, sunset) {
  if (typeof sunrise !== "string" || typeof sunset !== "string") {
    return "Daylight length unavailable";
  }
  const start = new Date(sunrise).getTime();
  const end = new Date(sunset).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return "Daylight length unavailable";
  }
  const totalMinutes = Math.round((end - start) / 60000);
  return "Daylight " + Math.floor(totalMinutes / 60) + "h " + (totalMinutes % 60) + "m";
}

function featureIcon(name) {
  const open =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const icons = {
    sunrise:
      '<path d="M3 19h18"/><path d="M5.5 19a6.5 6.5 0 0 1 13 0"/><path d="M12 3v5"/><path d="M4.9 7.9l2.8 2.8"/><path d="M19.1 7.9l-2.8 2.8"/>',
    sunset:
      '<path d="M3 19h18"/><path d="M5.5 19a6.5 6.5 0 0 1 13 0"/><path d="M12 3v5"/><path d="M4.9 8.9l2.8 2.8"/><path d="M19.1 8.9l-2.8 2.8"/><path d="M9 22h6"/>',
    uv:
      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    rain:
      '<path d="M7 16h10a4 4 0 0 0 .4-8A6 6 0 0 0 5.9 9.5 3.5 3.5 0 0 0 7 16Z"/><path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2"/>',
    pressure:
      '<circle cx="12" cy="12" r="9"/><path d="M12 14l4-4"/><path d="M12 3v2M21 12h-2M12 21v-2M3 12h2"/>',
    wind: '<path d="M3 8h10a3 3 0 1 0-3-3"/><path d="M3 12h14a3 3 0 1 1-3 3"/><path d="M3 16h7"/>'
  };
  return open + (icons[name] || "") + "</svg>";
}

function featureCard(tone, icon, label, value, hint, meter) {
  const meterMarkup = Number.isFinite(meter)
    ? '<div class="feature-meter" aria-hidden="true"><span style="width:' +
      Math.max(0, Math.min(100, Math.round(meter))) +
      '%"></span></div>'
    : "";

  return (
    '<article class="feature-card feature-' + tone + '">' +
    '<div class="feature-top">' +
    '<span class="feature-icon" aria-hidden="true">' + featureIcon(icon) + "</span>" +
    '<span class="feature-label">' + escapeHtml(label) + "</span>" +
    "</div>" +
    '<strong class="feature-value">' + escapeHtml(value) + "</strong>" +
    '<span class="feature-hint">' + escapeHtml(hint) + "</span>" +
    meterMarkup +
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
    featureCard(
      "sunrise",
      "sunrise",
      "Sunrise",
      formatSunTime(sunrise),
      formatDaylight(sunrise, sunset)
    ),
    featureCard("sunset", "sunset", "Sunset", formatSunTime(sunset), "Evening transition"),
    featureCard(
      "uv",
      "uv",
      "UV Index",
      Number.isFinite(uv) ? String(Math.round(uv)) : "--",
      Number.isFinite(uv) ? getUvLabel(uv) + " · " + getUvAdvice(uv) : getUvAdvice(uv),
      Number.isFinite(uv) ? (uv / 11) * 100 : null
    ),
    featureCard(
      "rain",
      "rain",
      "Rain Chance",
      Number.isFinite(rain) ? Math.round(rain) + "%" : "--",
      getRainAdvice(rain),
      Number.isFinite(rain) ? rain : null
    ),
    featureCard(
      "pressure",
      "pressure",
      "Pressure",
      metric(current.pressure_msl, " hPa"),
      "Sea-level pressure"
    ),
    featureCard(
      "wind",
      "wind",
      "Wind Gusts",
      metric(current.wind_gusts_10m, " km/h"),
      "Current peak gust"
    )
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
