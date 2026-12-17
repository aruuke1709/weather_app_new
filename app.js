
const $ = id => document.getElementById(id);

let fahrenheit = false;
let last = null;

const weatherMap = {
  0: ["Ясно", "☀️"],
  1: ["Преимущественно ясно", "🌤️"],
  2: ["Переменная облачность", "⛅"],
  3: ["Пасмурно", "☁️"],
  45: ["Туман", "🌫️"],
  48: ["Изморозь и туман", "🌫️"],
  51: ["Лёгкая морось", "🌦️"],
  53: ["Морось", "🌦️"],
  55: ["Сильная морось", "🌧️"],
  61: ["Небольшой дождь", "🌦️"],
  63: ["Умеренный дождь", "🌧️"],
  65: ["Сильный дождь", "🌧️"],
  71: ["Небольшой снег", "🌨️"],
  73: ["Снег", "❄️"],
  75: ["Сильный снег", "❄️"],
  80: ["Ливневый дождь", "🌦️"],
  81: ["Сильные ливни", "🌧️"],
  82: ["Очень сильные ливни", "⛈️"],
  95: ["Гроза", "⛈️"],
  96: ["Гроза с градом", "⛈️"],
  99: ["Сильная гроза с градом", "⛈️"]
};

function condition(code) {
  return weatherMap[code] || ["Переменная погода", "🌥️"];
}

function temp(celsius) {
  const value = fahrenheit
    ? celsius * 9 / 5 + 32
    : celsius;

  return Math.round(value) + (fahrenheit ? "°F" : "°C");
}

function time(value) {
  return value ? value.slice(11, 16) : "—";
}

// Советы по одежде
function outfit(temperature, code, wind) {
  const rain = [51,53,55,61,63,65,80,81,82,95,96,99].includes(code);
  const snow = [71,73,75].includes(code);

  let title;
  let icon;
  let description;

  if (temperature >= 27) {
    title = "Лёгкая одежда";
    icon = "🕶️";
    description = "Футболка, шорты или льняная одежда. Не забудьте солнцезащиту.";
  } else if (temperature >= 19) {
    title = "Комфортные лёгкие слои";
    icon = "👕";
    description = "Футболка с джинсами или лёгкой юбкой. Возьмите тонкий верхний слой.";
  } else if (temperature >= 10) {
    title = "Куртка и свитер";
    icon = "🧥";
    description = "Длинные брюки, свитер и лёгкая куртка.";
  } else if (temperature >= 0) {
    title = "Тёплое пальто";
    icon = "🧣";
    description = "Утеплённое пальто, несколько слоёв и закрытая обувь.";
  } else {
    title = "Зимняя одежда";
    icon = "🧤";
    description = "Термослои, тёплая куртка, шапка, перчатки и сапоги.";
  }

  if (rain) {
    icon = "☔";
    description += " Возьмите непромокаемую куртку и зонт.";
  }

  if (snow) {
    icon = "🥾";
    description += " Наденьте непромокаемые ботинки и тёплые носки.";
  }

  if (wind > 30) {
    description += " Ветер сильный — выбирайте ветронепроницаемый верх.";
  }

  $("outfitIcon").textContent = icon;
  $("outfitTitle").textContent = title;
  $("outfitText").textContent = description;
  $("tip").textContent =
    "Совет учитывает температуру, осадки и скорость ветра.";
}

// Получаем координаты города через Geocoding API
async function load(city) {
  if (!city) {
    $("condition").textContent = "Введите название города.";
    return;
  }

  $("condition").textContent = "Ищем город…";

  try {
    const geoResponse = await fetch(
      "https://geocoding-api.open-meteo.com/v1/search?name=" +
      encodeURIComponent(city) +
      "&count=1&language=ru&format=json"
    );

    if (!geoResponse.ok) {
      throw new Error("Не удалось найти город.");
    }

    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("Город не найден. Попробуйте другое название.");
    }

    const place = geoData.results[0];

    // Open-Meteo Forecast API
    const apiUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}` +
      `&longitude=${place.longitude}` +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m" +
      "&hourly=temperature_2m,weather_code" +
      "&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max" +
      "&timezone=auto&forecast_days=1";

    const weatherResponse = await fetch(apiUrl);

    if (!weatherResponse.ok) {
      throw new Error("Сервис погоды временно недоступен.");
    }

    const weatherData = await weatherResponse.json();

    last = {
      place,
      data: weatherData
    };

    render();

  } catch (error) {
    $("condition").textContent =
      error.message + " Проверьте интернет-соединение.";
  }
}

// Отображаем полученные данные
function render() {
  const place = last.place;
  const data = last.data;
  const current = data.current;
  const weather = condition(current.weather_code);

  $("place").textContent =
    place.name + (place.country ? ", " + place.country : "");

  $("date").textContent = current.time.replace("T", " · ");
  $("condition").textContent = weather[0];
  $("icon").textContent = weather[1];
  $("temp").textContent = temp(current.temperature_2m);

  $("feels").textContent = temp(current.apparent_temperature);
  $("wind").textContent = Math.round(current.wind_speed_10m) + " km/h";
  $("humidity").textContent = current.relative_humidity_2m + "%";

  $("uv").textContent = data.daily.uv_index_max[0] ?? "—";
  $("high").textContent = temp(data.daily.temperature_2m_max[0]);
  $("low").textContent = temp(data.daily.temperature_2m_min[0]);

  $("sunrise").textContent = time(data.daily.sunrise[0]);
  $("sunset").textContent = time(data.daily.sunset[0]);

  outfit(
    current.temperature_2m,
    current.weather_code,
    current.wind_speed_10m
  );

  // Почасовой прогноз на ближайшие 6 часов
  const hourly = data.hourly;
  let index = hourly.time.findIndex(value => value >= current.time);

  if (index < 0) index = 0;

  let html = "";

  for (
    let i = index;
    i < Math.min(hourly.time.length, index + 6);
    i++
  ) {
    const hourWeather = condition(hourly.weather_code[i]);
    const hourLabel = i === index
      ? "Сейчас"
      : hourly.time[i].slice(11, 16);

    html += `
      <div class="hour">
        <small>${hourLabel}</small>
        <div class="wi">${hourWeather[1]}</div>
        <b>${temp(hourly.temperature_2m[i])}</b>
      </div>
    `;
  }

  $("hours").innerHTML = html;
  $("updated").textContent = "Обновлено: " + current.time.replace("T", " ");
}

// Поиск по кнопке
$("searchBtn").addEventListener("click", () => {
  load($("city").value.trim());
});

// Поиск по Enter
$("city").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    load($("city").value.trim());
  }
});

// Переключение Celsius / Fahrenheit
$("unit").addEventListener("click", () => {
  fahrenheit = !fahrenheit;

  $("unit").textContent = fahrenheit
    ? "°F / °C"
    : "°C / °F";

  if (last) {
    render();
  }
});

// Начальная загрузка
load("Bishkek");
