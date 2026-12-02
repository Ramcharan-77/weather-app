const currentBox = document.getElementById("current-weather-box");
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const citySuggestions = document.getElementById("city-suggestions");
const themeToggle = document.getElementById("themeToggle");
const unitToggle = document.getElementById("unitToggle");
const refreshBtn = document.getElementById("refreshBtn");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const suggestionMap = new Map();
const DEFAULT_CITY = "";
const AUTO_REFRESH_MS = 60 * 1000;

let activeCity = DEFAULT_CITY;
let latestRequest = 0;
let suggestionTimer = 0;
let suggestionRequest = 0;
let hasLiveData = true;
let lastUpdatedAt = 0;
let refreshWeather = (silent) => loadCityWeather(activeCity, silent);

function getUnit() {
  return window.weatherState.celsius ? "C" : "F";
}

function convertTemp(value) {
  return formatTemp(value);
}

function metric(value, suffix) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "--";
  }
  return Math.round(value) + suffix;
}

function readLastLocation() {
  try {
    const parsed = JSON.parse(readLocal("weather_last_location"));
    if (
      parsed &&
      parsed.type === "coords" &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lon)
    ) {
      return {
        type: "coords",
        lat: parsed.lat,
        lon: parsed.lon,
        label: typeof parsed.label === "string" ? parsed.label.trim() : "",
        saveLabel: typeof parsed.saveLabel === "string" ? parsed.saveLabel.trim() : ""
      };
    }
    if (parsed && parsed.type === "city" && typeof parsed.city === "string" && parsed.city.trim()) {
      return { type: "city", city: parsed.city.trim() };
    }
  } catch {
    return { type: "city", city: DEFAULT_CITY };
  }
  return { type: "city", city: DEFAULT_CITY };
}

function rememberLocation(location) {
  writeLocal("weather_last_location", JSON.stringify(location));
}

function applyTheme(theme) {
  document.documentElement.classList.remove("theme-light", "theme-dark");
  if (theme === "light") {
    document.documentElement.classList.add("theme-light");
  } else if (theme === "dark") {
    document.documentElement.classList.add("theme-dark");
  }
  themeToggle.textContent = theme[0].toUpperCase() + theme.slice(1);
  writeLocal("weather_theme", theme);
}

function initTheme() {
  const stored = readLocal("weather_theme");
  if (stored === "light" || stored === "dark" || stored === "system") {
    applyTheme(stored);
    return;
  }
  applyTheme("system");
}

function initUnit() {
  const stored = readLocal("weather_unit");
  window.weatherState.celsius = stored !== "F";
  unitToggle.textContent = "°" + getUnit();
}

function showLoading(message) {
  currentBox.innerHTML =
    '<div class="status-card">' +
    '<span class="spinner" aria-hidden="true"></span>' +
    "<span>" + escapeHtml(message) + "</span>" +
    "</div>";
}

function showError(message, retry) {
  currentBox.innerHTML =
    '<div class="status-card error-card">' +
    "<div>" +
    "<strong>Couldn't load the weather</strong>" +
    "<p>" + escapeHtml(message) + "</p>" +
    '<button type="button" class="btn btn-small" id="retry-btn">Try again</button>' +
    "</div>" +
    "</div>";

  const retryBtn = document.getElementById("retry-btn");
  if (retryBtn && typeof retry === "function") {
    retryBtn.addEventListener("click", retry);
  }
}

function showDataSkeletons() {
  if (typeof renderDataSkeletons === "function") {
    renderDataSkeletons();
  }
}

function renderCurrentCard(data, saveLabel) {
  window.weatherState.lastWeatherData = data;
  window.weatherState.lastSaveLabel = saveLabel || null;

  const c = data.current;
  const updatedTime = new Date(c.time).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
  const alreadySaved = Boolean(saveLabel && isFavoriteCity(saveLabel));
  const isDay = c.is_day === 1;
  const windDirection = getWindDirection(c.wind_direction_10m);

  const meta = [
    "<span>Feels like " + convertTemp(c.apparent_temperature) + "</span>",
    "<span>Humidity " + metric(c.relative_humidity_2m, "%") + "</span>",
    "<span>Wind " + metric(c.wind_speed_10m, " km/h") + (windDirection ? " " + windDirection : "") + "</span>",
    Number.isFinite(c.wind_gusts_10m) ? "<span>Gusts " + metric(c.wind_gusts_10m, " km/h") + "</span>" : "",
    Number.isFinite(c.pressure_msl) ? "<span>Pressure " + metric(c.pressure_msl, " hPa") + "</span>" : ""
  ]
    .filter(Boolean)
    .join("");

  currentBox.innerHTML =
    '<div class="hero-card">' +
      '<div class="hero-main">' +
        '<span class="live-badge"><span class="live-dot" aria-hidden="true"></span>Live reading &bull; Updated ' + escapeHtml(updatedTime) + " &bull; Auto-refresh</span>" +
        "<h2>" + escapeHtml(data.city) + "</h2>" +
        '<p class="hero-desc">' + escapeHtml(getWeatherDescription(c.weather_code)) + " &bull; " + (isDay ? "Daytime" : "Night") + "</p>" +
        '<div class="hero-meta">' + meta + "</div>" +
        '<div class="hero-actions">' +
          (saveLabel
            ? '<button type="button" class="pill" data-save-city="' + escapeHtml(saveLabel) + '">' + (alreadySaved ? "Saved" : "Save City") + "</button>"
            : "") +
          '<button type="button" class="pill" data-use-gps>Use My GPS</button>' +
        "</div>" +
      "</div>" +
      '<div class="temp-block">' +
        getWeatherIcon(c.weather_code) +
        '<span class="temp-big">' + convertTemp(c.temperature_2m) + "</span>" +
      "</div>" +
    "</div>";

  const saveBtn = currentBox.querySelector("[data-save-city]");
  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      const city = saveBtn.dataset.saveCity;
      const nowSaved = toggleFavoriteCity(city);
      saveBtn.textContent = nowSaved ? "Saved" : "Save City";
    });
  }

  const gpsBtn = currentBox.querySelector("[data-use-gps]");
  if (gpsBtn) {
    gpsBtn.addEventListener("click", detectMyLocation);
  }

  if (typeof renderForecast === "function") {
    renderForecast(data.daily, c.time);
  }
  if (typeof renderHighlights === "function") {
    renderHighlights(data.daily, c);
  }
  if (typeof renderHourly === "function") {
    renderHourly(data.hourly, c.time);
  }
}

async function loadCityWeather(cityName, silent, remember) {
  const normalizedCity = String(cityName).trim();
  if (!normalizedCity) return;

  const requestId = ++latestRequest;
  activeCity = normalizedCity;
  refreshWeather = (quiet) => loadCityWeather(normalizedCity, quiet);

  if (!silent) {
    hasLiveData = false;
    showLoading("Loading live weather for " + normalizedCity + "...");
    showDataSkeletons();
  }

  try {
    const data = await fetchWeatherByCity(normalizedCity);
    if (requestId !== latestRequest) return;

    hasLiveData = true;
    lastUpdatedAt = Date.now();
    rememberLocation({ type: "city", city: normalizedCity });

    if (remember) {
      addSearchHistory(normalizedCity);
      if (typeof renderRecentSearches === "function") {
        renderRecentSearches();
      }
    }

    renderCurrentCard(data, normalizedCity);
  } catch (err) {
    if (requestId !== latestRequest) return;
    if (silent) return;
    hasLiveData = false;
    if (typeof clearForecast === "function") clearForecast();
    showError(err.message || "Unable to load weather.", () => loadCityWeather(normalizedCity));
  }
}

async function loadCoordsWeather(lat, lon, silent, saveLabel, location, remember) {
  const requestId = ++latestRequest;
  const storedLocation = location || { type: "coords", lat: lat, lon: lon };
  const displayLabel = typeof storedLocation.label === "string" ? storedLocation.label.trim() : "";
  const normalizedSaveLabel = typeof saveLabel === "string" ? saveLabel.trim() : "";

  refreshWeather = (quiet) =>
    loadCoordsWeather(lat, lon, quiet, normalizedSaveLabel, storedLocation);

  if (!silent) {
    hasLiveData = false;
    showLoading(
      displayLabel
        ? "Loading live weather for " + displayLabel + "..."
        : "Detecting weather at your location..."
    );
    showDataSkeletons();
  }

  try {
    const data = await fetchWeatherByCoords(lat, lon, displayLabel);
    if (requestId !== latestRequest) return;

    hasLiveData = true;
    lastUpdatedAt = Date.now();
    rememberLocation(storedLocation);

    if (remember && normalizedSaveLabel) {
      addSearchHistory(normalizedSaveLabel);
      if (typeof renderRecentSearches === "function") {
        renderRecentSearches();
      }
    }

    renderCurrentCard(data, normalizedSaveLabel || null);
  } catch (err) {
    if (requestId !== latestRequest) return;
    if (silent) return;
    hasLiveData = false;
    if (typeof clearForecast === "function") clearForecast();
    showError(err.message || "Unable to load weather.", () =>
      loadCoordsWeather(lat, lon, false, normalizedSaveLabel, storedLocation)
    );
  }
}

function detectMyLocation() {
  if (!navigator.geolocation) {
    showError("Geolocation is not supported by this browser.", () => loadCityWeather(activeCity));
    return;
  }

  showLoading("Detecting your exact GPS location...");
  showDataSkeletons();

  navigator.geolocation.getCurrentPosition(
    (pos) => loadCoordsWeather(pos.coords.latitude, pos.coords.longitude),
    () => {
      if (typeof clearForecast === "function") clearForecast();
      showError("Location permission denied. Allow access and try again.", detectMyLocation);
    },
    { timeout: 10000 }
  );
}

function scheduleCitySuggestions() {
  window.clearTimeout(suggestionTimer);
  const query = cityInput.value.trim();
  const requestId = ++suggestionRequest;

  if (query.length < 2) {
    citySuggestions.innerHTML = "";
    return;
  }

  suggestionTimer = window.setTimeout(async () => {
    try {
      const suggestions = await fetchCitySuggestions(query);
      if (requestId !== suggestionRequest) return;

      suggestionMap.clear();
      citySuggestions.innerHTML = suggestions
        .map((item) => {
          suggestionMap.set(item.label, item);
          return '<option value="' + escapeHtml(item.label) + '"></option>';
        })
        .join("");
    } catch {
      if (requestId === suggestionRequest) {
        citySuggestions.innerHTML = "";
      }
    }
  }, 250);
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const label = cityInput.value.trim();
  if (!label) return;

  const suggestion = suggestionMap.get(label);
  window.clearTimeout(suggestionTimer);
  suggestionRequest += 1;
  cityInput.value = "";
  citySuggestions.innerHTML = "";
  suggestionMap.clear();

  if (
    suggestion &&
    Number.isFinite(suggestion.lat) &&
    Number.isFinite(suggestion.lon)
  ) {
    const location = {
      type: "coords",
      lat: suggestion.lat,
      lon: suggestion.lon,
      label: suggestion.label,
      saveLabel: suggestion.value
    };
    loadCoordsWeather(
      suggestion.lat,
      suggestion.lon,
      false,
      suggestion.value,
      location,
      true
    );
    return;
  }

  loadCityWeather(suggestion ? suggestion.value : label, false, true);
});

cityInput.addEventListener("input", scheduleCitySuggestions);

themeToggle.addEventListener("click", () => {
  const current = readLocal("weather_theme") || "light";
  const next = current === "light" ? "dark" : current === "dark" ? "system" : "light";
  applyTheme(next);
});

unitToggle.addEventListener("click", () => {
  window.weatherState.celsius = !window.weatherState.celsius;
  writeLocal("weather_unit", getUnit());
  unitToggle.textContent = "°" + getUnit();
  if (window.weatherState.lastWeatherData) {
    renderCurrentCard(window.weatherState.lastWeatherData, window.weatherState.lastSaveLabel);
  }
});

refreshBtn.addEventListener("click", () => refreshWeather(false));

clearHistoryBtn.addEventListener("click", () => {
  if (getSearchHistory().length) {
    clearSearchHistory();
  }
});

document.addEventListener("keydown", (event) => {
  const tag = document.activeElement && document.activeElement.tagName;
  if (event.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
    event.preventDefault();
    cityInput.focus();
  }
});

const initialLocation = readLastLocation();

initTheme();
initUnit();

if (initialLocation.type === "coords") {
  loadCoordsWeather(
    initialLocation.lat,
    initialLocation.lon,
    false,
    initialLocation.saveLabel,
    {
      type: "coords",
      lat: initialLocation.lat,
      lon: initialLocation.lon,
      label: initialLocation.label,
      saveLabel: initialLocation.saveLabel
    }
  );
} else {
  activeCity = initialLocation.city;
  loadCityWeather(initialLocation.city);
}

function refreshIfStale() {
  if (hasLiveData && Date.now() - lastUpdatedAt >= AUTO_REFRESH_MS) {
    refreshWeather(true);
  }
}

setInterval(() => {
  if (!document.hidden && hasLiveData) {
    refreshWeather(true);
  }
}, AUTO_REFRESH_MS);

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    refreshIfStale();
  }
});

window.addEventListener("online", refreshIfStale);
