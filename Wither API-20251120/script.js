const input = document.querySelector("#cityInput");
const btn = document.querySelector("#searchBtn");
const loader = document.querySelector("#loader");
const result = document.querySelector("#result");
const errorBox = document.querySelector("#error");

const elCity = document.querySelector("#cityName");
const elTemp = document.querySelector("#temperature");
const elText = document.querySelector("#weatherText");
const elEmoji = document.querySelector("#weatherEmoji");
const elWind = document.querySelector("#wind");
const elHum = document.querySelector("#humidity");
const elFeelsLike = document.querySelector("#feelsLike");
const elUpd = document.querySelector("#updated");
const elForecast = document.querySelector("#forecast");
const elSunrise = document.querySelector("#sunrise");
const elSunset = document.querySelector("#sunset");

// Weather dictionary
const WEATHER = {
  0: { text: "Ясно", emoji: "☀️" },
  1: { text: "Преимущественно ясно", emoji: "🌤️" },
  2: { text: "Переменная облачность", emoji: "⛅" },
  3: { text: "Пасмурно", emoji: "☁️" },
  45: { text: "Туман", emoji: "🌫️" },
  48: { text: "Туман с изморозью", emoji: "🌫️" },
  51: { text: "Лёгкая морось", emoji: "🌦️" },
  53: { text: "Умеренная морось", emoji: "🌦️" },
  55: { text: "Сильная морось", emoji: "🌧️" },
  61: { text: "Лёгкий дождь", emoji: "🌦️" },
  63: { text: "Умеренный дождь", emoji: "🌧️" },
  65: { text: "Сильный дождь", emoji: "🌧️" },
  71: { text: "Лёгкий снег", emoji: "🌨️" },
  73: { text: "Умеренный снег", emoji: "🌨️" },
  75: { text: "Сильный снег", emoji: "❄️" },
  80: { text: "Ливневый дождь", emoji: "🌧️" },
  81: { text: "Сильный ливень", emoji: "🌧️" },
  82: { text: "Очень сильный ливень", emoji: "🌧️" },
  95: { text: "Гроза", emoji: "⛈️" },
  96: { text: "Гроза с градом", emoji: "⛈️" },
  99: { text: "Сильная гроза с градом", emoji: "⛈️" }
};

// Events
btn.addEventListener("click", handleSearch);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleSearch();
});

function handleSearch() {
  const city = input.value.trim();
  if (!city) {
    showError("Введите название города");
    return;
  }
  loadByCity(city);
}

// Main function
async function loadByCity(city) {
  try {
    console.log("Loading weather for:", city);
    toggleLoading(true);
    hideError();

    // Geocoding API call
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=ru&format=json`;
    
    console.log("Fetching geolocation...");
    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) throw new Error("Ошибка геокодинга");

    const geoData = await geoRes.json();
    console.log("Geolocation data:", geoData);

    const place = geoData?.results?.[0];
    if (!place) throw new Error("Город не найден");

    const { latitude, longitude, name, country } = place;

    // Weather API call
    const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,apparent_temperature&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto`;
    
    console.log("Fetching weather data...");
    const wRes = await fetch(wUrl);
    if (!wRes.ok) throw new Error("Не удалось получить погоду");

    const wData = await wRes.json();
    console.log("Weather data:", wData);

    renderCurrent({ name, country }, wData.current);
    renderSunTimes(wData.daily);
    renderForecast(wData.daily);
    
  } catch (err) {
    console.error("Error:", err);
    showError(err.message || "Что-то пошло не так");
  } finally {
    toggleLoading(false);
  }
}

// Render current weather
function renderCurrent(place, current) {
  const label = `${place.name}${place.country ? ", " + place.country : ""}`;
  const code = current?.weather_code;
  const wm = WEATHER[code] || { text: "Неизвестно", emoji: "❔" };

  elCity.textContent = label;
  elTemp.textContent = current?.temperature_2m != null ? Math.round(current.temperature_2m) + "°" : "—";
  elText.textContent = wm.text;
  elEmoji.textContent = wm.emoji;
  elWind.textContent = current?.wind_speed_10m != null ? Math.round(current.wind_speed_10m) + " м/с" : "—";
  elHum.textContent = current?.relative_humidity_2m != null ? Math.round(current.relative_humidity_2m) + "%" : "—";
  elFeelsLike.textContent = current?.apparent_temperature != null ? Math.round(current.apparent_temperature) + "°" : "—";
  
  elUpd.textContent = new Date().toLocaleDateString('ru-RU', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  result.style.display = 'block';
}

// Sunrise and sunset
function renderSunTimes(daily) {
  if (daily?.sunrise?.[0] && daily?.sunset?.[0]) {
    const sunriseTime = new Date(daily.sunrise[0]).toLocaleTimeString('ru-RU', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    const sunsetTime = new Date(daily.sunset[0]).toLocaleTimeString('ru-RU', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    
    elSunrise.textContent = sunriseTime;
    elSunset.textContent = sunsetTime;
  } else {
    elSunrise.textContent = "—";
    elSunset.textContent = "—";
  }
}

// 5-day forecast
function renderForecast(daily) {
  elForecast.innerHTML = "";
  if (!daily?.time?.length) return;

  const daysCount = Math.min(daily.time.length, 5);

  for (let i = 0; i < daysCount; i++) {
    const date = daily.time[i];
    const code = daily.weather_code?.[i];
    const tmax = daily.temperature_2m_max?.[i];
    const tmin = daily.temperature_2m_min?.[i];
    const precipProb = daily.precipitation_probability_max?.[i];
    const wm = WEATHER[code] || { text: "—", emoji: "❔" };

    const div = document.createElement("div");
    div.className = "card-day";
    div.innerHTML = `
      <div class="day-info">
        <div class="day-date">${formatDate(date)}</div>
        <div class="day-emoji">${wm.emoji}</div>
        <div class="day-description">${wm.text}</div>
      </div>
      <div class="day-temps">
        <div class="day-temp">${Math.round(tmax)}°</div>
        <div class="day-precip">💧 ${precipProb != null ? Math.round(precipProb) + '%' : '0%'}</div>
      </div>
    `;
    elForecast.appendChild(div);
  }
}

// Format date
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('ru-RU', { 
    weekday: 'short', 
    day: 'numeric', 
    month: 'short' 
  });
}

// Helper functions
function toggleLoading(show) {
  if (show) {
    loader.style.display = 'block';
    result.style.display = 'none';
  } else {
    loader.style.display = 'none';
    result.style.display = 'block';
  }
}

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.style.display = 'block';
  result.style.display = 'none';
}

function hideError() {
  errorBox.textContent = "";
  errorBox.style.display = 'none';
}

// Initialize with default city
loadByCity("Bishkek");
