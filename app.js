/**
 * WeatherScope — Real-Time Weather Dashboard
 *
 * Demonstrates:
 *  - Fetch API + async/await
 *  - Nested JSON parsing
 *  - Comprehensive error handling
 *  - Dynamic DOM rendering
 *  - City search functionality
 */

// ─── Configuration ────────────────────────────────────────────────────────────

const CONFIG = {
  BASE_URL: "https://api.openweathermap.org/data/2.5/weather",
};

// Load saved API key from localStorage
let API_KEY = localStorage.getItem("owm_api_key") || "";

// ─── DOM References ────────────────────────────────────────────────────────────

const dom = {
  searchForm:   document.getElementById("searchForm"),
  cityInput:    document.getElementById("cityInput"),
  searchBtn:    document.getElementById("searchBtn"),
  btnText:      document.querySelector(".btn-text"),
  btnLoader:    document.querySelector(".btn-loader"),

  errorBanner:  document.getElementById("errorBanner"),
  errorMessage: document.getElementById("errorMessage"),
  errorClose:   document.getElementById("errorClose"),

  dashboard:    document.getElementById("dashboard"),
  emptyState:   document.getElementById("emptyState"),

  // API Key
  apiKeyInput:  document.getElementById("apiKeyInput"),
  apiKeySave:   document.getElementById("apiKeySave"),

  // Hero
  heroCity:     document.getElementById("heroCity"),
  heroCountry:  document.getElementById("heroCountry"),
  heroIcon:     document.getElementById("heroIcon"),
  heroTemp:     document.getElementById("heroTemp"),
  heroDesc:     document.getElementById("heroDesc"),
  heroFeels:    document.getElementById("heroFeels"),
  heroDate:     document.getElementById("heroDate"),
  heroTime:     document.getElementById("heroTime"),
  heroUpdate:   document.getElementById("heroUpdate"),

  // Unit toggles
  btnC:         document.getElementById("btnC"),
  btnF:         document.getElementById("btnF"),

  // Metrics
  valHumidity:  document.getElementById("valHumidity"),
  barHumidity:  document.getElementById("barHumidity"),
  valWind:      document.getElementById("valWind"),
  valWindDir:   document.getElementById("valWindDir"),
  valPressure:  document.getElementById("valPressure"),
  valVisibility:document.getElementById("valVisibility"),
  valSunrise:   document.getElementById("valSunrise"),
  valSunset:    document.getElementById("valSunset"),
  valCloud:     document.getElementById("valCloud"),
  barCloud:     document.getElementById("barCloud"),
  valLat:       document.getElementById("valLat"),
  valLon:       document.getElementById("valLon"),

  // JSON viewer
  jsonToggle:   document.getElementById("jsonToggle"),
  jsonViewer:   document.getElementById("jsonViewer"),
  jsonPre:      document.getElementById("jsonPre"),
};

// ─── State ────────────────────────────────────────────────────────────────────

let state = {
  data: null,       // raw API response
  unit: "C",        // "C" or "F"
  clockTimer: null,
};

// ─── Utilities ────────────────────────────────────────────────────────────────

function toF(celsius) {
  return (celsius * 9) / 5 + 32;
}

function formatTemp(celsius, unit) {
  const val = unit === "F" ? toF(celsius) : celsius;
  return `${Math.round(val)}°${unit}`;
}

function windDirection(deg) {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(deg / 45) % 8];
}

function formatTime(unixTs, offsetSec) {
  const d = new Date((unixTs + offsetSec) * 1000);
  const h = String(d.getUTCHours()).padStart(2, "0");
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function formatDate(unixTs, offsetSec) {
  const d = new Date((unixTs + offsetSec) * 1000);
  return d.toUTCString().slice(0, 16); // e.g. "Wed, 03 Jun 2026"
}

function weatherEmoji(id) {
  if (id >= 200 && id < 300) return "⛈️";
  if (id >= 300 && id < 400) return "🌦️";
  if (id >= 500 && id < 600) return "🌧️";
  if (id >= 600 && id < 700) return "❄️";
  if (id >= 700 && id < 800) return "🌫️";
  if (id === 800)             return "☀️";
  if (id === 801)             return "🌤️";
  if (id <= 804)              return "☁️";
  return "🌡️";
}

// ─── Clock ────────────────────────────────────────────────────────────────────

function startClock(offsetSec) {
  if (state.clockTimer) clearInterval(state.clockTimer);

  function tick() {
    const now = Math.floor(Date.now() / 1000);
    dom.heroTime.textContent = formatTime(now, offsetSec);
  }

  tick();
  state.clockTimer = setInterval(tick, 1000);
}

// ─── Render ───────────────────────────────────────────────────────────────────

function renderDashboard(data) {
  const { name, sys, weather, main, wind, visibility, clouds, coord, timezone, dt } = data;
  const w = weather[0];

  // Hero
  dom.heroCity.textContent    = name;
  dom.heroCountry.textContent = sys.country;
  dom.heroIcon.textContent    = weatherEmoji(w.id);
  dom.heroDesc.textContent    = w.description;
  dom.heroFeels.textContent   = `Feels like ${formatTemp(main.feels_like, state.unit)}`;
  dom.heroTemp.textContent    = formatTemp(main.temp, state.unit);
  dom.heroDate.textContent    = formatDate(dt, timezone);
  dom.heroUpdate.textContent  = `Updated at ${formatTime(dt, timezone)}`;

  startClock(timezone);

  // Metrics
  dom.valHumidity.textContent  = `${main.humidity}%`;
  dom.barHumidity.style.width  = `${main.humidity}%`;

  const windKph = (wind.speed * 3.6).toFixed(1);
  dom.valWind.textContent      = `${windKph} km/h`;
  dom.valWindDir.textContent   = wind.deg !== undefined ? `Direction: ${windDirection(wind.deg)}` : "—";

  dom.valPressure.textContent  = main.pressure;
  dom.valVisibility.textContent = visibility ? (visibility / 1000).toFixed(1) : "—";

  dom.valSunrise.textContent   = formatTime(sys.sunrise, timezone);
  dom.valSunset.textContent    = formatTime(sys.sunset, timezone);

  dom.valCloud.textContent     = `${clouds.all}%`;
  dom.barCloud.style.width     = `${clouds.all}%`;

  dom.valLat.textContent       = `Lat: ${coord.lat}°`;
  dom.valLon.textContent       = `Lon: ${coord.lon}°`;

  // JSON viewer
  dom.jsonPre.textContent = JSON.stringify(data, null, 2);

  // Show dashboard
  dom.emptyState.hidden  = true;
  dom.dashboard.hidden   = false;
}

function updateTempDisplay() {
  if (!state.data) return;
  const { main } = state.data;
  dom.heroTemp.textContent  = formatTemp(main.temp, state.unit);
  dom.heroFeels.textContent = `Feels like ${formatTemp(main.feels_like, state.unit)}`;
}

// ─── API ──────────────────────────────────────────────────────────────────────

async function fetchWeather(city) {
  if (!API_KEY) {
    throw new Error("No API key set. Please enter your OpenWeatherMap API key above.");
  }

  const url = `${CONFIG.BASE_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
  const res = await fetch(url);
  const json = await res.json();

  if (!res.ok) {
    const msg = json.message
      ? `${json.message.charAt(0).toUpperCase()}${json.message.slice(1)}`
      : `Error ${res.status}`;
    throw new Error(msg);
  }

  return json;
}

// ─── UI Helpers ───────────────────────────────────────────────────────────────

function setLoading(on) {
  dom.searchBtn.disabled     = on;
  dom.btnText.hidden         = on;
  dom.btnLoader.hidden       = !on;
}

function showError(msg) {
  dom.errorMessage.textContent = msg;
  dom.errorBanner.hidden       = false;
}

function hideError() {
  dom.errorBanner.hidden = true;
  dom.errorMessage.textContent = "";
}

// ─── API Key Handler ──────────────────────────────────────────────────────────

// Pre-fill if key already saved
if (API_KEY) dom.apiKeyInput.value = API_KEY;

dom.apiKeySave.addEventListener("click", () => {
  const key = dom.apiKeyInput.value.trim();
  if (!key) return;
  API_KEY = key;
  localStorage.setItem("owm_api_key", key);
  dom.apiKeySave.textContent = "✓ Saved";
  dom.apiKeySave.style.background = "var(--success)";
  setTimeout(() => {
    dom.apiKeySave.textContent = "Save";
    dom.apiKeySave.style.background = "";
  }, 2000);
});

// ─── Event Handlers ───────────────────────────────────────────────────────────

dom.searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const city = dom.cityInput.value.trim();
  if (!city) return;

  hideError();
  setLoading(true);

  try {
    const data   = await fetchWeather(city);
    state.data   = data;
    renderDashboard(data);
  } catch (err) {
    showError(err.message || "Something went wrong. Please try again.");
  } finally {
    setLoading(false);
  }
});

dom.errorClose.addEventListener("click", hideError);

dom.btnC.addEventListener("click", () => {
  if (state.unit === "C") return;
  state.unit = "C";
  dom.btnC.classList.add("active");
  dom.btnC.setAttribute("aria-pressed", "true");
  dom.btnF.classList.remove("active");
  dom.btnF.setAttribute("aria-pressed", "false");
  updateTempDisplay();
});

dom.btnF.addEventListener("click", () => {
  if (state.unit === "F") return;
  state.unit = "F";
  dom.btnF.classList.add("active");
  dom.btnF.setAttribute("aria-pressed", "true");
  dom.btnC.classList.remove("active");
  dom.btnC.setAttribute("aria-pressed", "false");
  updateTempDisplay();
});

dom.jsonToggle.addEventListener("click", () => {
  const expanded = dom.jsonToggle.getAttribute("aria-expanded") === "true";
  dom.jsonToggle.setAttribute("aria-expanded", String(!expanded));
  dom.jsonViewer.hidden = expanded;
});


