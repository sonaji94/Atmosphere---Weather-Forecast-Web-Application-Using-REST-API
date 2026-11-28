/**
 * Weather Application - Client Script
 * Interacts with WeatherAPI to fetch and display real-time weather data
 */

// WeatherAPI configuration
const API_KEY = '837d2677572c4970a0782634262811';
const BASE_URL = 'https://api.weatherapi.com/v1/current.json';

// Application State
let currentWeatherData = null;
let currentUnit = 'C'; // 'C' for Celsius, 'F' for Fahrenheit

// DOM Elements
const searchForm = document.getElementById('searchForm');
const locationInput = document.getElementById('locationInput');
const geoBtn = document.getElementById('geoBtn');
const quickChips = document.querySelectorAll('.chip');

const btnCelsius = document.getElementById('btnCelsius');
const btnFahrenheit = document.getElementById('btnFahrenheit');

const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');
const weatherCard = document.getElementById('weatherCard');

// Data Elements
const cityNameEl = document.getElementById('cityName');
const regionCountryEl = document.getElementById('regionCountry');
const localTimeEl = document.getElementById('localTime');
const weatherIconEl = document.getElementById('weatherIcon');
const weatherConditionEl = document.getElementById('weatherCondition');
const tempValueEl = document.getElementById('tempValue');
const tempUnitEl = document.getElementById('tempUnit');
const feelsLikeValueEl = document.getElementById('feelsLikeValue');
const feelsLikeUnitEl = document.getElementById('feelsLikeUnit');
const humidityValueEl = document.getElementById('humidityValue');
const humidityDescEl = document.getElementById('humidityDesc');
const windValueEl = document.getElementById('windValue');
const windUnitEl = document.getElementById('windUnit');
const windDirectionEl = document.getElementById('windDirection');
const uvValueEl = document.getElementById('uvValue');
const uvLevelEl = document.getElementById('uvLevel');
const aqiBadgeEl = document.getElementById('aqiBadge');
const aqiDescEl = document.getElementById('aqiDesc');
const pressureValueEl = document.getElementById('pressureValue');
const visibilityValueEl = document.getElementById('visibilityValue');
const visibilityUnitEl = document.getElementById('visibilityUnit');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  // Fetch default location on initial load
  fetchWeatherData('London');
});

/**
 * Attach UI event listeners
 */
function setupEventListeners() {
  // Search submit
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = locationInput.value.trim();
    if (query) {
      fetchWeatherData(query);
    }
  });

  // Quick suggestion chips
  quickChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const city = chip.getAttribute('data-city');
      locationInput.value = city;
      fetchWeatherData(city);
    });
  });

  // Geolocation button
  geoBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showError('Geolocation is not supported by your browser.');
      return;
    }

    showLoading();
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const query = `${position.coords.latitude},${position.coords.longitude}`;
        fetchWeatherData(query);
      },
      (error) => {
        showError('Unable to retrieve your location. Please check browser permissions.');
      }
    );
  });

  // Unit Toggle
  btnCelsius.addEventListener('click', () => {
    if (currentUnit !== 'C') {
      currentUnit = 'C';
      btnCelsius.classList.add('active');
      btnFahrenheit.classList.remove('active');
      updateDisplayUnits();
    }
  });

  btnFahrenheit.addEventListener('click', () => {
    if (currentUnit !== 'F') {
      currentUnit = 'F';
      btnFahrenheit.classList.add('active');
      btnCelsius.classList.remove('active');
      updateDisplayUnits();
    }
  });
}

/**
 * Fetch weather from WeatherAPI
 * @param {string} query City name, postal code, or "lat,lon"
 */
async function fetchWeatherData(query) {
  showLoading();

  try {
    const url = `${BASE_URL}?key=${API_KEY}&q=${encodeURIComponent(query)}&aqi=yes`;
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || data.error) {
      const errorText = (data.error && data.error.message) 
        ? data.error.message 
        : 'Location not found. Please try another search.';
      showError(errorText);
      return;
    }

    currentWeatherData = data;
    renderWeatherData(data);
    showCard();
  } catch (err) {
    showError('Network error. Please check your internet connection.');
  }
}

/**
 * Render weather information to the UI
 * @param {object} data API response data
 */
function renderWeatherData(data) {
  const { location, current } = data;

  // Location
  cityNameEl.textContent = location.name;
  regionCountryEl.textContent = [location.region, location.country].filter(Boolean).join(', ');
  
  if (location.localtime) {
    localTimeEl.querySelector('span').textContent = formatLocalTime(location.localtime);
  }

  // Condition & Icon (WeatherAPI gives protocol-relative url '//cdn.weatherapi.com/...')
  weatherConditionEl.textContent = current.condition.text;
  let iconUrl = current.condition.icon;
  if (iconUrl.startsWith('//')) {
    iconUrl = 'https:' + iconUrl;
  }
  weatherIconEl.src = iconUrl;
  weatherIconEl.alt = current.condition.text;

  // Temperature & metrics depending on current unit
  updateDisplayUnits();

  // Humidity
  humidityValueEl.textContent = current.humidity;
  humidityDescEl.textContent = getHumidityDescription(current.humidity);

  // UV Index
  uvValueEl.textContent = current.uv;
  uvLevelEl.textContent = getUvDescription(current.uv);

  // Pressure
  pressureValueEl.textContent = current.pressure_mb;

  // Air Quality
  if (current.air_quality && current.air_quality['us-epa-index']) {
    const aqi = getAqiData(current.air_quality['us-epa-index']);
    aqiBadgeEl.textContent = aqi.label;
    aqiBadgeEl.className = `aqi-badge ${aqi.className}`;
    aqiDescEl.textContent = `PM2.5: ${Math.round(current.air_quality.pm2_5 || 0)} µg/m³`;
  } else {
    aqiBadgeEl.textContent = 'N/A';
    aqiBadgeEl.className = 'aqi-badge';
    aqiDescEl.textContent = 'Air quality not reported';
  }
}

/**
 * Updates temperature, wind, and visibility according to selected unit (°C or °F)
 */
function updateDisplayUnits() {
  if (!currentWeatherData) return;
  const current = currentWeatherData.current;

  if (currentUnit === 'C') {
    tempValueEl.textContent = Math.round(current.temp_c);
    tempUnitEl.textContent = '°C';
    feelsLikeValueEl.textContent = Math.round(current.feelslike_c);
    feelsLikeUnitEl.textContent = '°C';

    windValueEl.textContent = current.wind_kph;
    windUnitEl.textContent = 'km/h';

    visibilityValueEl.textContent = current.vis_km;
    visibilityUnitEl.textContent = 'km';
  } else {
    tempValueEl.textContent = Math.round(current.temp_f);
    tempUnitEl.textContent = '°F';
    feelsLikeValueEl.textContent = Math.round(current.feelslike_f);
    feelsLikeUnitEl.textContent = '°F';

    windValueEl.textContent = current.wind_mph;
    windUnitEl.textContent = 'mph';

    visibilityValueEl.textContent = current.vis_miles;
    visibilityUnitEl.textContent = 'mi';
  }

  windDirectionEl.textContent = `Direction: ${current.wind_dir} (${current.wind_degree}°)`;
}

/**
 * Format local time string (e.g. "2026-11-28 08:38") to readable format
 */
function formatLocalTime(localtimeStr) {
  try {
    const parts = localtimeStr.split(' ');
    if (parts.length === 2) {
      const timePart = parts[1];
      const [h, m] = timePart.split(':');
      const hour = parseInt(h, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const formattedHour = hour % 12 || 12;
      return `${parts[0]} • ${formattedHour}:${m} ${ampm}`;
    }
    return localtimeStr;
  } catch (e) {
    return localtimeStr;
  }
}

/**
 * UV index description helper
 */
function getUvDescription(uv) {
  if (uv <= 2) return 'Low risk';
  if (uv <= 5) return 'Moderate risk';
  if (uv <= 7) return 'High risk';
  if (uv <= 10) return 'Very high risk';
  return 'Extreme risk';
}

/**
 * Humidity description helper
 */
function getHumidityDescription(humidity) {
  if (humidity < 30) return 'Dry air';
  if (humidity <= 60) return 'Comfortable';
  return 'Humid';
}

/**
 * Air Quality Index mapping based on US EPA standard (1-6)
 */
function getAqiData(index) {
  switch (index) {
    case 1:
      return { label: 'Good', className: 'aqi-good' };
    case 2:
      return { label: 'Moderate', className: 'aqi-moderate' };
    case 3:
      return { label: 'Sensitive', className: 'aqi-unhealthy-sensitive' };
    case 4:
      return { label: 'Unhealthy', className: 'aqi-unhealthy' };
    case 5:
      return { label: 'Very Unhealthy', className: 'aqi-very-unhealthy' };
    case 6:
      return { label: 'Hazardous', className: 'aqi-hazardous' };
    default:
      return { label: 'Moderate', className: 'aqi-moderate' };
  }
}

// UI State Switchers
function showLoading() {
  loadingState.classList.remove('hidden');
  errorState.classList.add('hidden');
  weatherCard.classList.add('hidden');
}

function showError(message) {
  loadingState.classList.add('hidden');
  weatherCard.classList.add('hidden');
  errorMessage.textContent = message;
  errorState.classList.remove('hidden');
}

function showCard() {
  loadingState.classList.add('hidden');
  errorState.classList.add('hidden');
  weatherCard.classList.remove('hidden');
}
