const input = document.querySelector("#cityInput");
const btn = document.querySelector("#searchBtn");
const loader = document.querySelector("#loader");
const result = document.querySelector("#result");
const errorBox = document.querySelector("#error");

const locBtn = document.querySelector("#locBtn");
const favCheck = document.querySelector("#favCheck");
const favBox = document.querySelector("#favorites");
const elCity = document.querySelector("#cityName");
const elTemp = document.querySelector("#temperature");
const elText = document.querySelector("#weatherText");
const elEmoji = document.querySelector("#weatherEmoji");
const elAdvice = document.querySelector("#advice");
const elWind = document.querySelector("#wind");
const elHum = document.querySelector("#humidity");
const elTZ = document.querySelector("#timezone");
const elUpd = document.querySelector("#updated");
const elForecast = document.querySelector("#forecast");
let currentCity="";

const WEATHER = {
  0: { text: "Ясно", emoji: "☀️" },
  1: { text: "Преимущественно ясно", emoji: "🌤️" },
  2: { text: "Переменная облачность", emoji: "⛅" },
  3: { text: "Пасмурно", emoji: "☁️" },
  45: { text: "Туман", emoji: "🌫️" },
  48: { text: "Изморозь", emoji: "🌫️" },
  51: { text: "Лёгкая морось", emoji: "🌦️" },
  53: { text: "Морось", emoji: "🌦️" },
  55: { text: "Сильная морось", emoji: "🌧️" },
  56: { text: "Ледяная морось", emoji: "🌧️" },
  57: { text: "Сильная ледяная морось", emoji: "🌧️" },
  61: { text: "Лёгкий дождь", emoji: "🌦️" },
  63: { text: "Дождь", emoji: "🌧️" },
  65: { text: "Ливень", emoji: "🌧️" },
  66: { text: "Ледяной дождь", emoji: "🌧️" },
  67: { text: "Сильный ледяной дождь", emoji: "🌧️" },
  71: { text: "Снег", emoji: "🌨️" },
  73: { text: "Снегопад", emoji: "❄️" },
  75: { text: "Сильный снег", emoji: "❄️" },
  77: { text: "Снежная крупа", emoji: "❄️" },
  80: { text: "Ливневый дождь", emoji: "🌧️" },
  81: { text: "Сильный ливень", emoji: "🌧️" },
  82: { text: "Очень сильный ливень", emoji: "🌧️" },
  85: { text: "Снегопад", emoji: "🌨️" },
  86: { text: "Сильный снегопад", emoji: "❄️" },
  95: { text: "Гроза", emoji: "⛈️" },
  96: { text: "Гроза с градом", emoji: "⛈️" },
  99: { text: "Сильная гроза с градом", emoji: "⛈️" }
};

btn.addEventListener("click", () => {
  const city = input.value.trim();

  if (!city) {
    showError("Введите название города");
    return;
  }

  loadByCity(city);
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    btn.click();
  }
});

async function loadByCity(city) {
  try {
    toggleLoading(true);
    hideError();

    const geoUrl = 
      "https://geocoding-api.open-meteo.com/v1/search?name=" +
      encodeURIComponent(city) +
      "&count=1&language=ru&format=json";

    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) {
      throw new Error("Не удалось найти город");
    }

    const geoData = await geoRes.json();
    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("Город не найден. Проверьте название.");
    }
    const place = geoData.results[0];

    const latitude = place.latitude;
    const longitude = place.longitude;
    const name = place.name;
    const country = place.country;
    const timezone = place.timezone;

    const weatherUrl =
      "https://api.open-meteo.com/v1/forecast?" +
      "latitude=" + latitude +
      "&longitude=" + longitude +
      "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
      "&wind_speed_unit=ms&forecast_days=7&timezone=auto";

    const weatherRes = await fetch(weatherUrl);

    if (!weatherRes.ok) {
      throw new Error("Не удалось получить погоду");
    }

    const weatherData = await weatherRes.json();

    if (!weatherData.current || !weatherData.daily) {
      throw new Error("Данные о погоде отсутствуют");
    }

    renderCurrent(
      { name: name, country: country, timezone: timezone },
      weatherData.current,
      weatherData.timezone
    );

    renderForecast(weatherData.daily);
    currentCity = name;
    showFavs();

    localStorage.setItem("lastCity", name);
    input.value = name;

  } catch (error) {
    showError(error.message || "Что-то пошло не так");
  } finally {
    toggleLoading(false);
  }
}

function getAdvice(temp, code, wind) {
  let text;
  if (temp <= -15) text = "Очень холодно: тёплая куртка, шапка, шарф и перчатки.";
  else if (temp <= -5) text = "Мороз: зимняя куртка, шапка и перчатки.";
  else if (temp <= 5) text = "Холодно: тёплая куртка и шапка.";
  else if (temp <= 15) text = "Прохладно: куртка или плотная кофта.";
  else if (temp <= 24) text = "Комфортно: лёгкая кофта или футболка.";
  else text = "Жарко: лёгкая одежда и желательно вода с собой.";

  const rain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
  const snow = [71, 73, 75, 77, 85, 86].includes(code);

  if (rain) text += " Возьмите зонт.";
  if (snow) text += " Нужна непромокаемая обувь.";
  if (wind >= 10) text += " На улице ветрено.";
  return text;
}


function renderCurrent(place, current, timezone) {
  const label =
    place.name + (place.country ? ", " + place.country : "");

  const weather = WEATHER[current.weather_code] || {
    text: "Неизвестно",
    emoji: "❔"
  };

  elCity.textContent = label;

  elTemp.textContent =
    current.temperature_2m != null
      ? Math.round(current.temperature_2m) + "°C"
      : "—";
  
  const t = current.temperature_2m;
  if (t != null) {
  elTemp.style.color =
    t <= -10 ? "#1d4ed8" : t <= 0 ? "#2563eb" : t <= 15 ? "#0ea5e9" : t <= 25 ? "#f59e0b" : "#ef4444";
  }

  elText.textContent = weather.text;
  elEmoji.textContent = weather.emoji;

  elWind.textContent = current.wind_speed_10m ?? "—";
  elHum.textContent = current.relative_humidity_2m ?? "—";
  elTZ.textContent = timezone || place.timezone || "—";
  elAdvice.textContent =
  current.temperature_2m != null
    ? "Совет: " + getAdvice(current.temperature_2m, current.weather_code, current.wind_speed_10m)
    : "";

  elUpd.textContent = new Date().toLocaleString("ru-RU");

  result.classList.remove("hidden");
}

function renderForecast(daily) {
  elForecast.innerHTML = "";

  if (!daily || !daily.time || daily.time.length === 0) {
    return;
  }

  const daysCount = Math.min(daily.time.length, 7);

  for (let i = 0; i < daysCount; i++) {
    const date = daily.time[i];
    const code = daily.weather_code[i];

    const maxTemp = daily.temperature_2m_max[i];
    const minTemp = daily.temperature_2m_min[i];

    const weather = WEATHER[code] || {
      text: "Нет данных",
      emoji: "❔"
    };

    const dayCard = document.createElement("div");
    dayCard.className = "card-day";

    const dateParts = date.split("-");
    const yearPart = dateParts[0];
    const monthPart = dateParts[1];
    const dayPart = dateParts[2];

    const dayName = new Date(date + "T12:00").toLocaleDateString("ru-RU", { weekday: "short" });
    const formattedDate = i === 0 ? "Сегодня" : dayName + ", " + dayPart + "." + monthPart;

    const min = minTemp != null ? Math.round(minTemp) + "°" : "—";
    const max = maxTemp != null ? Math.round(maxTemp) + "°" : "—";

    dayCard.innerHTML =
      '<div class="date">' + formattedDate + '</div>' +
      '<div class="emoji">' + weather.emoji + '</div>' +
      '<div class="text">' + weather.text + '</div>' +
      '<div class="temps">' + min + ' / ' + max + '</div>';

    elForecast.appendChild(dayCard);
  }
}

function toggleLoading(isLoading) {
  loader.classList.toggle("hidden", !isLoading);

  if (isLoading) {
    result.classList.add("hidden");
  }
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
  result.classList.add("hidden");
}

function hideError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

// Моё местоположение
locBtn.addEventListener("click", () => {
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        toggleLoading(true);
        hideError();

        const url =
          "https://api.open-meteo.com/v1/forecast?" +
          "latitude=" + pos.coords.latitude +
          "&longitude=" + pos.coords.longitude +
          "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code" +
          "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
          "&wind_speed_unit=ms&forecast_days=7&timezone=auto";

        const res = await fetch(url);
        const data = await res.json();

        currentCity = "";
        renderCurrent({ name: "Моё местоположение", country: "" }, data.current, data.timezone);
        renderForecast(data.daily);
        showFavs();
      } catch (error) {
        showError("Не удалось получить погоду");
      } finally {
        toggleLoading(false);
      }
    },
    () => showError("Разрешите доступ к местоположению в браузере")
  );
});

// Избранное
function getFavs() {
  return JSON.parse(localStorage.getItem("favs") || "[]");
}

function showFavs() {
  const favs = getFavs();
  favBox.innerHTML = "";

  favs.forEach((city) => {
    const b = document.createElement("button");
    b.textContent = city;
    b.addEventListener("click", () => loadByCity(city));
    favBox.appendChild(b);
  });

  favCheck.checked = favs.includes(currentCity);
}

favCheck.addEventListener("change", () => {
  if (!currentCity) {
    favCheck.checked = false;
    return;
  }

  let favs = getFavs();
  if (favCheck.checked) {
    if (!favs.includes(currentCity)) favs.push(currentCity);
  } else {
    favs = favs.filter((c) => c !== currentCity);
  }

  localStorage.setItem("favs", JSON.stringify(favs));
  showFavs();
});

showFavs();

loadByCity(localStorage.getItem("Lastcity") || "Bishkek" );