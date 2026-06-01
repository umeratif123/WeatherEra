const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const WMO = {
  0:  ['Clear sky',           '☀️'],
  1:  ['Mainly clear',        '🌤️'],
  2:  ['Partly cloudy',       '⛅'],
  3:  ['Overcast',            '☁️'],
  45: ['Foggy',               '🌫️'],
  48: ['Icy fog',             '🌫️'],
  51: ['Light drizzle',       '🌦️'],
  53: ['Drizzle',             '🌦️'],
  55: ['Heavy drizzle',       '🌧️'],
  61: ['Slight rain',         '🌧️'],
  63: ['Rain',                '🌧️'],
  65: ['Heavy rain',          '🌧️'],
  71: ['Slight snow',         '🌨️'],
  73: ['Snow',                '❄️'],
  75: ['Heavy snow',          '❄️'],
  77: ['Snow grains',         '🌨️'],
  80: ['Rain showers',        '🌦️'],
  81: ['Rain showers',        '🌧️'],
  82: ['Violent showers',     '⛈️'],
  85: ['Snow showers',        '🌨️'],
  86: ['Heavy snow showers',  '❄️'],
  95: ['Thunderstorm',        '⛈️'],
  96: ['Thunderstorm + hail', '⛈️'],
  99: ['Thunderstorm + hail', '⛈️'],
};

function show(id, display = 'flex') {
  document.getElementById(id).style.display = display;
}

function hide(id) {
  document.getElementById(id).style.display = 'none';
}

function setText(id, val) {
  document.getElementById(id).textContent = val;
}

async function searchWeather() {
  const city = document.getElementById('cityInput').value.trim();
  if (!city) return;

  hide('weatherCard');
  hide('errorMsg');
  show('loader');

  try {
    // Step 1: Geocode city → lat/lon
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error('City not found. Try another name.');
    }

    const { latitude, longitude, name, country } = geoData.results[0];

    // Step 2: Fetch weather data
    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation_probability,uv_index,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&forecast_days=7&timezone=auto`
    );
    const w = await weatherRes.json();
    const c = w.current;
    const d = w.daily;

    // Populate current weather
    setText('cityName', name);
    setText('countryName', country);
    setText('tempVal', Math.round(c.temperature_2m) + '°C');
    setText('feelsLike', `Feels like ${Math.round(c.apparent_temperature)}°C`);

    const [condText, condIcon] = WMO[c.weather_code] || ['Unknown', '🌡️'];
    setText('condText', condText);
    setText('condIcon', condIcon);

    setText('humidity', c.relative_humidity_2m + '%');
    setText('wind', Math.round(c.wind_speed_10m) + ' km/h');
    setText('rain', (c.precipitation_probability ?? 0) + '%');

    const uv = Math.round(c.uv_index ?? 0);
    setText('uv', uv);
    document.getElementById('uvFill').style.width = Math.min(uv / 11 * 100, 100) + '%';

    // Populate 7-day forecast
    const row = document.getElementById('forecastRow');
    row.innerHTML = '';
    for (let i = 0; i < 7; i++) {
      const date = new Date(d.time[i]);
      const dayName = i === 0 ? 'Today' : DAYS[date.getDay()];
      const [, fIcon] = WMO[d.weather_code[i]] || ['', '🌡️'];
      row.innerHTML += `
        <div class="forecast-card">
          <div class="forecast-day">${dayName}</div>
          <div class="forecast-icon">${fIcon}</div>
          <div class="forecast-temps">
            ${Math.round(d.temperature_2m_max[i])}°
            <span class="forecast-low"> / ${Math.round(d.temperature_2m_min[i])}°</span>
          </div>
        </div>`;
    }

    hide('loader');
    show('weatherCard', 'block');

  } catch (err) {
    hide('loader');
    const errEl = document.getElementById('errorMsg');
    errEl.textContent = err.message || 'Something went wrong.';
    errEl.style.display = 'block';
  }
}

// Allow pressing Enter to search
document.getElementById('cityInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') searchWeather();
});
