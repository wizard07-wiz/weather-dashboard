import React, { useState } from 'react';

export default function WeatherDashboard() {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchHistory, setSearchHistory] = useState([]);

  // Fetch coordinates from city name using Geocoding API
  const fetchCityCoordinates = async (cityName) => {
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          cityName
        )}&count=1&language=en&format=json`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Parse nested response structure
      if (!data.results || data.results.length === 0) {
        throw new Error(`City "${cityName}" not found. Please try another search.`);
      }

      const result = data.results[0];
      return {
        latitude: result.latitude,
        longitude: result.longitude,
        name: result.name,
        country: result.country,
        timezone: result.timezone,
      };
    } catch (err) {
      throw new Error(
        err instanceof TypeError
          ? 'Network error: Unable to reach the geocoding service. Check your internet connection.'
          : err.message
      );
    }
  };

  // Fetch weather data using coordinates
  const fetchWeatherData = async (latitude, longitude, timezone) => {
    try {
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,apparent_temperature,is_day&temperature_unit=celsius&wind_speed_unit=kmh&timezone=${timezone}`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.current;
    } catch (err) {
      throw new Error(
        err instanceof TypeError
          ? 'Network error: Unable to fetch weather data. Please try again.'
          : err.message
      );
    }
  };

  // Get weather description from WMO code
  const getWeatherDescription = (code) => {
    const weatherCodes = {
      0: { desc: 'Clear sky', icon: 'ti-sun' },
      1: { desc: 'Mainly clear', icon: 'ti-cloud-sun' },
      2: { desc: 'Partly cloudy', icon: 'ti-cloud' },
      3: { desc: 'Overcast', icon: 'ti-cloud' },
      45: { desc: 'Foggy', icon: 'ti-mist' },
      48: { desc: 'Foggy with rime', icon: 'ti-mist' },
      51: { desc: 'Light drizzle', icon: 'ti-cloud-drizzle' },
      53: { desc: 'Moderate drizzle', icon: 'ti-cloud-drizzle' },
      55: { desc: 'Dense drizzle', icon: 'ti-cloud-drizzle' },
      61: { desc: 'Slight rain', icon: 'ti-cloud-rain' },
      63: { desc: 'Moderate rain', icon: 'ti-cloud-rain' },
      65: { desc: 'Heavy rain', icon: 'ti-cloud-rain' },
      71: { desc: 'Slight snow', icon: 'ti-cloud-snow' },
      73: { desc: 'Moderate snow', icon: 'ti-cloud-snow' },
      75: { desc: 'Heavy snow', icon: 'ti-cloud-snow' },
      80: { desc: 'Slight showers', icon: 'ti-cloud-rain' },
      81: { desc: 'Moderate showers', icon: 'ti-cloud-rain' },
      82: { desc: 'Violent showers', icon: 'ti-cloud-rain' },
      85: { desc: 'Slight snow showers', icon: 'ti-cloud-snow' },
      86: { desc: 'Heavy snow showers', icon: 'ti-cloud-snow' },
      95: { desc: 'Thunderstorm', icon: 'ti-cloud-bolt' },
      96: { desc: 'Thunderstorm with hail', icon: 'ti-cloud-bolt' },
      99: { desc: 'Thunderstorm with hail', icon: 'ti-cloud-bolt' },
    };
    return weatherCodes[code] || { desc: 'Unknown', icon: 'ti-help' };
  };

  // Main search handler with comprehensive error handling
  const handleSearch = async (e) => {
    e.preventDefault();

    // Input validation
    if (!city.trim()) {
      setError('Please enter a city name');
      return;
    }

    setLoading(true);
    setError(null);
    setWeather(null);

    try {
      // Step 1: Get coordinates from city name
      const coordinates = await fetchCityCoordinates(city.trim());

      // Step 2: Fetch weather data for those coordinates
      const weatherData = await fetchWeatherData(
        coordinates.latitude,
        coordinates.longitude,
        coordinates.timezone
      );

      // Step 3: Combine and structure the response
      const completeWeather = {
        ...weatherData,
        location: {
          name: coordinates.name,
          country: coordinates.country,
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
        },
      };

      setWeather(completeWeather);
      
      // Add to search history
      const newEntry = `${coordinates.name}, ${coordinates.country}`;
      setSearchHistory((prev) =>
        [newEntry, ...prev.filter((item) => item !== newEntry)].slice(0, 5)
      );
    } catch (err) {
      setError(err.message || 'An unexpected error occurred. Please try again.');
      console.error('Weather fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleHistoryClick = async (historyCity) => {
    setCity(historyCity.split(',')[0].trim());
    // Trigger search with the history city
    const formEvent = new Event('submit', { bubbles: true });
    // We'll handle this by setting city and searching
    setLoading(true);
    setError(null);
    setWeather(null);

    try {
      const coordinates = await fetchCityCoordinates(historyCity.split(',')[0].trim());
      const weatherData = await fetchWeatherData(
        coordinates.latitude,
        coordinates.longitude,
        coordinates.timezone
      );

      const completeWeather = {
        ...weatherData,
        location: {
          name: coordinates.name,
          country: coordinates.country,
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
        },
      };

      setWeather(completeWeather);
    } catch (err) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const weatherInfo = weather ? getWeatherDescription(weather.weather_code) : null;

  return (
    <div style={{ padding: '1.5rem 0', background: 'var(--color-background-primary)' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '24px', fontWeight: '500', margin: '0 0 0.5rem' }}>
            Weather Dashboard
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', margin: 0 }}>
            Real-time weather data powered by OpenMeteo API
          </p>
        </div>

        {/* Search Form */}
        <form
          onSubmit={handleSearch}
          style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '1.5rem',
          }}
        >
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Search by city name..."
            style={{
              flex: 1,
              padding: '0.75rem 1rem',
              fontSize: '14px',
              border: '0.5px solid var(--color-border-tertiary)',
              borderRadius: 'var(--border-radius-md)',
              fontFamily: 'var(--font-sans)',
            }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: 'var(--color-background-info)',
              color: 'var(--color-text-info)',
              border: 'none',
              borderRadius: 'var(--border-radius-md)',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: '500',
              fontSize: '14px',
              opacity: loading ? 0.6 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <i className="ti ti-search" style={{ fontSize: '16px' }} aria-hidden="true"></i>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {/* Search History */}
        {searchHistory.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: '0 0 0.75rem' }}>
              Recent searches
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {searchHistory.map((historyItem) => (
                <button
                  key={historyItem}
                  onClick={() => handleHistoryClick(historyItem)}
                  style={{
                    padding: '0.5rem 0.75rem',
                    fontSize: '13px',
                    backgroundColor: 'var(--color-background-secondary)',
                    border: '0.5px solid var(--color-border-tertiary)',
                    borderRadius: 'var(--border-radius-md)',
                    cursor: 'pointer',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  {historyItem}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div
            style={{
              background: 'var(--color-background-danger)',
              border: '0.5px solid var(--color-border-danger)',
              borderRadius: 'var(--border-radius-md)',
              padding: '1rem',
              marginBottom: '1.5rem',
              display: 'flex',
              gap: '12px',
              alignItems: 'flex-start',
            }}
          >
            <i className="ti ti-alert-circle" style={{ fontSize: '20px', color: 'var(--color-text-danger)', flexShrink: 0 }} aria-hidden="true"></i>
            <div>
              <p style={{ fontSize: '14px', color: 'var(--color-text-danger)', margin: '0 0 0.25rem', fontWeight: '500' }}>
                Error
              </p>
              <p style={{ fontSize: '13px', color: 'var(--color-text-danger)', margin: 0 }}>
                {error}
              </p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div
            style={{
              textAlign: 'center',
              padding: '2rem',
              color: 'var(--color-text-secondary)',
            }}
          >
            <div style={{ fontSize: '14px', marginBottom: '1rem' }}>Fetching weather data...</div>
            <div
              style={{
                display: 'inline-block',
                width: '24px',
                height: '24px',
                border: '2px solid var(--color-border-secondary)',
                borderTop: '2px solid var(--color-text-info)',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
              }}
            />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {/* Weather Display */}
        {weather && !loading && (
          <div
            style={{
              background: 'var(--color-background-primary)',
              border: '0.5px solid var(--color-border-tertiary)',
              borderRadius: 'var(--border-radius-lg)',
              padding: '1.5rem',
            }}
          >
            {/* Location Header */}
            <div style={{ marginBottom: '1.5rem', borderBottom: '0.5px solid var(--color-border-tertiary)', paddingBottom: '1rem' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '500', margin: '0 0 0.5rem' }}>
                <i className="ti ti-map-pin" style={{ fontSize: '18px', marginRight: '8px', verticalAlign: '-2px' }} aria-hidden="true"></i>
                {weather.location.name}, {weather.location.country}
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: 0 }}>
                Lat: {weather.location.latitude.toFixed(2)}°, Lon: {weather.location.longitude.toFixed(2)}°
              </p>
            </div>

            {/* Current Weather */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <div>
                <div style={{ fontSize: '48px', fontWeight: '500', color: 'var(--color-text-primary)' }}>
                  {Math.round(weather.temperature_2m)}°
                </div>
                <p style={{ fontSize: '16px', color: 'var(--color-text-secondary)', margin: '0.25rem 0 0' }}>
                  <i className={`ti ${weatherInfo.icon}`} style={{ fontSize: '18px', marginRight: '6px', verticalAlign: '-2px' }} aria-hidden="true"></i>
                  {weatherInfo.desc}
                </p>
                <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', margin: '0.5rem 0 0' }}>
                  Feels like {Math.round(weather.apparent_temperature)}°
                </p>
              </div>
              <i
                className={`ti ${weatherInfo.icon}`}
                style={{
                  fontSize: '80px',
                  color: 'var(--color-text-secondary)',
                  opacity: 0.7,
                }}
                aria-hidden="true"
              ></i>
            </div>

            {/* Weather Metrics Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              {/* Humidity */}
              <div
                style={{
                  background: 'var(--color-background-secondary)',
                  borderRadius: 'var(--border-radius-md)',
                  padding: '1rem',
                }}
              >
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: '0 0 0.5rem' }}>
                  <i className="ti ti-droplet" style={{ fontSize: '16px', marginRight: '6px' }} aria-hidden="true"></i>
                  Humidity
                </p>
                <p style={{ fontSize: '20px', fontWeight: '500', margin: 0 }}>
                  {weather.relative_humidity_2m}%
                </p>
              </div>

              {/* Wind Speed */}
              <div
                style={{
                  background: 'var(--color-background-secondary)',
                  borderRadius: 'var(--border-radius-md)',
                  padding: '1rem',
                }}
              >
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: '0 0 0.5rem' }}>
                  <i className="ti ti-wind" style={{ fontSize: '16px', marginRight: '6px' }} aria-hidden="true"></i>
                  Wind Speed
                </p>
                <p style={{ fontSize: '20px', fontWeight: '500', margin: 0 }}>
                  {Math.round(weather.wind_speed_10m)} km/h
                </p>
              </div>

              {/* Wind Direction */}
              <div
                style={{
                  background: 'var(--color-background-secondary)',
                  borderRadius: 'var(--border-radius-md)',
                  padding: '1rem',
                }}
              >
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: '0 0 0.5rem' }}>
                  <i className="ti ti-compass" style={{ fontSize: '16px', marginRight: '6px' }} aria-hidden="true"></i>
                  Wind Direction
                </p>
                <p style={{ fontSize: '20px', fontWeight: '500', margin: 0 }}>
                  {Math.round(weather.wind_direction_10m)}°
                </p>
              </div>

              {/* Day/Night */}
              <div
                style={{
                  background: 'var(--color-background-secondary)',
                  borderRadius: 'var(--border-radius-md)',
                  padding: '1rem',
                }}
              >
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: '0 0 0.5rem' }}>
                  <i className={`ti ${weather.is_day ? 'ti-sun' : 'ti-moon'}`} style={{ fontSize: '16px', marginRight: '6px' }} aria-hidden="true"></i>
                  Time of Day
                </p>
                <p style={{ fontSize: '20px', fontWeight: '500', margin: 0 }}>
                  {weather.is_day ? 'Daytime' : 'Nighttime'}
                </p>
              </div>
            </div>

            {/* API Info */}
            <div
              style={{
                marginTop: '1.5rem',
                paddingTop: '1rem',
                borderTop: '0.5px solid var(--color-border-tertiary)',
                fontSize: '12px',
                color: 'var(--color-text-secondary)',
              }}
            >
              <p style={{ margin: 0 }}>
                Data from Open-Meteo (free weather API) • Updated now
              </p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!weather && !loading && !error && (
          <div
            style={{
              textAlign: 'center',
              padding: '2rem',
              color: 'var(--color-text-secondary)',
              background: 'var(--color-background-secondary)',
              borderRadius: 'var(--border-radius-lg)',
            }}
          >
            <i className="ti ti-cloud-search" style={{ fontSize: '48px', marginBottom: '1rem', display: 'block', opacity: 0.5 }} aria-hidden="true"></i>
            <p style={{ fontSize: '14px', margin: '0 0 0.5rem' }}>
              Search for a city to see weather data
            </p>
            <p style={{ fontSize: '12px', margin: 0 }}>
              Try searching for London, Tokyo, New York, or any other city
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
