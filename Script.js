      const state = {
        selectedCity: null,
        selectedDate: null,
        temperatureUnit: 'celsius',
        windUnit: 'kmh',
        precipitationUnit: 'mm',
        weatherData: null,
        dailyDates: []
      };

      const statusBox = document.getElementById('statusBox');
      const cityInput = document.getElementById('cityInput');
      const weatherContent = document.getElementById('weatherContent');
      const searchForm = document.getElementById('searchForm');
      const dailyForecastEl = document.getElementById('dailyForecast');
      const hourlyListEl = document.getElementById('hourlyList');
      const daySelectorMenu = document.getElementById('daySelectorMenu');
      const daySelectorToggle = document.getElementById('daySelectorToggle');

      const unitConfig = {
        temperature: {
          celsius: '°C',
          fahrenheit: '°F'
        },
        wind: {
          kmh: 'km/h',
          mph: 'mph'
        },
        precipitation: {
          mm: 'mm',
          in: 'in'
        }
      };

      function showStatus(message, type = 'info') {
        statusBox.classList.remove('hidden');
        statusBox.textContent = message;
        statusBox.classList.toggle('loading', type === 'loading');
        statusBox.classList.toggle('error', type === 'error');
      }

      function hideStatus() {
        statusBox.classList.add('hidden');
      }

      document.querySelectorAll('[data-unit-group]').forEach((button) => {
        button.addEventListener('click', () => {
          const group = button.dataset.unitGroup;
          const value = button.dataset.unitValue;

          if (group === 'temperature') state.temperatureUnit = value;
          if (group === 'wind') state.windUnit = value;
          if (group === 'precipitation') state.precipitationUnit = value;

          document.querySelectorAll(`[data-unit-group="${group}"]`).forEach((option) => {
            option.classList.toggle('chosen', option.dataset.unitValue === value);
          });

          if (state.weatherData) {
            renderWeather();
          }
        });
      });

      function convertTemperature(value) {
        if (state.temperatureUnit === 'fahrenheit') {
          return (value * 9) / 5 + 32;
        }
        return value;
      }

      function convertWind(value) {
        if (state.windUnit === 'mph') {
          return value * 0.621371;
        }
        return value;
      }

      function convertPrecipitation(value) {
        if (state.precipitationUnit === 'in') {
          return value / 25.4;
        }
        return value;
      }

      function formatTemperature(value, includeUnit = true) {
        const converted = Math.round(convertTemperature(value));
        return `${converted}${includeUnit ? '°' : ''}`;
      }

      function formatWind(value) {
        const converted = Math.round(convertWind(value));
        return `${converted} ${unitConfig.wind[state.windUnit]}`;
      }

      function formatPrecipitation(value) {
        const converted = Number(convertPrecipitation(value)).toFixed(state.precipitationUnit === 'in' ? 2 : 0);
        return `${converted} ${unitConfig.precipitation[state.precipitationUnit]}`;
      }

      function weatherIconForCode(code, isDay = true) {
        const map = {
          0: isDay ? './assets/images/icon-sunny.webp' : './assets/images/icon-sunny.webp',
          1: './assets/images/icon-sunny.webp',
          2: './assets/images/icon-partly-cloudy.webp',
          3: './assets/images/icon-overcast.webp',
          45: './assets/images/icon-fog.webp',
          48: './assets/images/icon-fog.webp',
          51: './assets/images/icon-drizzle.webp',
          53: './assets/images/icon-drizzle.webp',
          55: './assets/images/icon-drizzle.webp',
          56: './assets/images/icon-drizzle.webp',
          57: './assets/images/icon-drizzle.webp',
          61: './assets/images/icon-rain.webp',
          63: './assets/images/icon-rain.webp',
          65: './assets/images/icon-rain.webp',
          66: './assets/images/icon-rain.webp',
          67: './assets/images/icon-rain.webp',
          71: './assets/images/icon-snow.webp',
          73: './assets/images/icon-snow.webp',
          75: './assets/images/icon-snow.webp',
          77: './assets/images/icon-snow.webp',
          80: './assets/images/icon-rain.webp',
          81: './assets/images/icon-rain.webp',
          82: './assets/images/icon-rain.webp',
          85: './assets/images/icon-snow.webp',
          86: './assets/images/icon-snow.webp',
          95: './assets/images/icon-storm.webp',
          96: './assets/images/icon-storm.webp',
          99: './assets/images/icon-storm.webp'
        };

        return map[code] || './assets/images/icon-sunny.webp';
      }

      function formatDay(dateString) {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date);
      }

      function formatLongDate(dateString) {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('en-US', {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        }).format(date);
      }

      function formatHourlyLabel(dateString) {
        const time = new Date(dateString);
        return new Intl.DateTimeFormat('en-US', { hour: 'numeric' }).format(time);
      }

      function getDateKey(date) {
        return new Date(date).toISOString().slice(0, 10);
      }

      function buildDaySelector() {
        if (!state.weatherData || !state.weatherData.daily) return;

        const dates = state.weatherData.daily.time;
        const selected = state.selectedDate || dates[0];
        daySelectorMenu.innerHTML = '';

        dates.forEach((date, index) => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = `dropdown-item ${selected === date ? 'active' : ''}`;
          item.textContent = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date(date));
          item.addEventListener('click', () => {
            state.selectedDate = date;
            daySelectorToggle.textContent = item.textContent;
            renderHourlyForecast();
            document.querySelectorAll('#daySelectorMenu .dropdown-item').forEach((option) => {
              option.classList.toggle('active', option === item);
            });
          });
          daySelectorMenu.appendChild(item);
        });

        daySelectorToggle.textContent = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date(selected));
      }

      function renderDailyForecast() {
        if (!state.weatherData) return;

        const daily = state.weatherData.daily;
        const dailyForecastHTML = daily.time.slice(0, 7).map((date, idx) => {
          const max = Math.round(convertTemperature(daily.temperature_2m_max[idx]));
          const min = Math.round(convertTemperature(daily.temperature_2m_min[idx]));
          const code = daily.weather_code[idx];

          return `
            <article class="day-card" aria-label="${formatDay(date)} forecast">
              <div class="day-name">${formatDay(date)}</div>
              <img class="day-icon" src="${weatherIconForCode(code, true)}" alt="${formatDay(date)} weather" />
              <div class="temps">
                <span>${max}°</span>
                <span class="min">${min}°</span>
              </div>
            </article>
          `;
        }).join('');

        dailyForecastEl.innerHTML = dailyForecastHTML;
      }

      function renderHourlyForecast() {
        if (!state.weatherData) return;
        const hourly = state.weatherData.hourly;
        const selectedDate = state.selectedDate || hourly.time[0].slice(0, 10);

        const filtered = hourly.time
          .map((time, index) => ({ time, temperature: hourly.temperature_2m[index], code: hourly.weather_code[index] }))
          .filter((entry) => entry.time.startsWith(selectedDate))
          .filter((entry) => {
            const hour = Number(entry.time.slice(11, 13));
            return hour >= 15 && hour <= 22;
          })
          .slice(0, 8);

        if (!filtered.length) {
          hourlyListEl.innerHTML = '<div class="hour-row"><div class="hour-left"><span class="time-label">No hourly data</span></div></div>';
          return;
        }

        hourlyListEl.innerHTML = filtered.map((entry) => {
          const hour = new Date(entry.time);
          const value = Math.round(convertTemperature(entry.temperature));
          const label = new Intl.DateTimeFormat('en-US', { hour: 'numeric' }).format(hour);
          const icon = weatherIconForCode(entry.code, true);
          return `
            <div class="hour-row">
              <div class="hour-left">
                <img class="hour-icon" src="${icon}" alt="" />
                <span class="time-label">${label}</span>
              </div>
              <span class="hour-temp">${value}°</span>
            </div>
          `;
        }).join('');
      }

      function renderWeather() {
        if (!state.weatherData) return;

        const current = state.weatherData.current;
        const currentCode = current.weather_code;
        const location = state.selectedCity || 'Berlin, Germany';

        const locationText = document.getElementById('locationName');
        const locationDate = document.getElementById('locationDate');
        const currentTemp = document.getElementById('currentTemperature');
        const currentIcon = document.getElementById('currentWeatherIcon');

        locationText.textContent = location;
        locationDate.textContent = formatLongDate(state.weatherData.current.time);
        currentTemp.innerHTML = `${Math.round(convertTemperature(current.temperature_2m))}<span class="deg">°</span>`;
        currentIcon.src = weatherIconForCode(currentCode, true);

        document.getElementById('feelsLikeValue').textContent = `${Math.round(convertTemperature(current.apparent_temperature))}°`;
        document.getElementById('humidityValue').textContent = `${Math.round(current.relative_humidity_2m)}%`;
        document.getElementById('windValue').textContent = formatWind(current.wind_speed_10m);
        document.getElementById('precipitationValue').textContent = formatPrecipitation(current.precipitation);

        renderDailyForecast();
        buildDaySelector();
        renderHourlyForecast();
        weatherContent.classList.remove('hidden');
        hideStatus();
      }

      async function loadWeather(latitude, longitude, locationLabel, countryLabel) {
        showStatus('Search in progress', 'loading');

        try {
          const params = new URLSearchParams({
            latitude,
            longitude,
            current: 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
            hourly: 'temperature_2m,weather_code',
            daily: 'weather_code,temperature_2m_max,temperature_2m_min',
            timezone: 'auto',
            temperature_unit: state.temperatureUnit === 'fahrenheit' ? 'fahrenheit' : 'celsius',
            wind_speed_unit: state.windUnit === 'mph' ? 'mph' : 'kmh',
            precipitation_unit: state.precipitationUnit === 'in' ? 'inch' : 'mm'
          });

          const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);

          if (!response.ok) {
            throw new Error('Failed to load forecast');
          }

          const data = await response.json();
          state.weatherData = data;
          state.selectedCity = `${locationLabel}, ${countryLabel}`;
          state.selectedDate = data.daily.time[0];
          renderWeather();
        } catch (error) {
          showStatus('Something went wrong. Please try again.', 'error');
          weatherContent.classList.add('hidden');
        }
      }

      async function searchCity(cityName) {
        const query = cityName.trim();
        if (!query) {
          showStatus('Please enter a place name.', 'error');
          return;
        }

        try {
          const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
          const response = await fetch(geocodeUrl);
          const result = await response.json();

          if (!result.results || !result.results.length) {
            weatherContent.classList.add('hidden');
            showStatus('No search result found!', 'error');
            return;
          }

          const match = result.results[0];
          const label = match.name;
          const country = match.country || 'Unknown';

          await loadWeather(match.latitude, match.longitude, label, country);
        } catch (error) {
          weatherContent.classList.add('hidden');
          showStatus('Something went wrong. Please try again.', 'error');
        }
      }

      searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const cityName = cityInput.value;
        searchCity(cityName);
      });

      const defaultLocation = {
        name: 'Berlin',
        country: 'Germany',
        latitude: 52.52,
        longitude: 13.405
      };

      loadWeather(defaultLocation.latitude, defaultLocation.longitude, defaultLocation.name, defaultLocation.country);
