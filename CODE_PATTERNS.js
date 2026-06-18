// ============================================================================
// WEATHER DASHBOARD: ASYNC JAVASCRIPT & REST API CODE PATTERNS
// ============================================================================

// ============================================================================
// 1. BASIC FETCH WITH ASYNC/AWAIT
// ============================================================================

// Simple GET request
async function getWeather(city) {
  const response = await fetch(`https://api.example.com/weather?city=${city}`);
  const data = await response.json();
  return data;
}

// Usage
getWeather('London').then(data => console.log(data));


// ============================================================================
// 2. ERROR HANDLING PATTERNS
// ============================================================================

// Pattern 1: Basic try/catch
async function fetchWeatherBasic(city) {
  try {
    const response = await fetch(`/api/weather?city=${city}`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Fetch failed:', error);
  }
}

// Pattern 2: Check HTTP status
async function fetchWeatherWithStatus(city) {
  try {
    const response = await fetch(`/api/weather?city=${city}`);
    
    // IMPORTANT: fetch() doesn't reject on HTTP errors!
    // Must check response.ok or status manually
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    if (error instanceof TypeError) {
      console.error('Network error - check connection');
    } else {
      console.error('API error:', error.message);
    }
    throw error;
  }
}

// Pattern 3: Network vs API errors
async function fetchWeatherRobust(city) {
  try {
    const response = await fetch(`/api/weather?city=${city}`);
    
    if (!response.ok) {
      // HTTP error
      const errorData = await response.json();
      throw new Error(errorData.message || `API Error: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Validate returned data
    if (!data.temperature || !data.humidity) {
      throw new Error('Invalid API response structure');
    }
    
    return data;
  } catch (error) {
    // Distinguish error types
    if (error instanceof TypeError) {
      return { error: 'Network error - check your internet connection' };
    } else if (error instanceof SyntaxError) {
      return { error: 'Invalid response - server returned bad JSON' };
    } else {
      return { error: error.message };
    }
  }
}

// Pattern 4: Timeout handling
async function fetchWithTimeout(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`Request timeout after ${timeoutMs}ms`);
    }
    throw error;
  }
}


// ============================================================================
// 3. PARSING NESTED JSON RESPONSES
// ============================================================================

// Example API response
const apiResponse = {
  status: 'success',
  data: {
    location: {
      name: 'London',
      coordinates: {
        latitude: 51.5085,
        longitude: -0.1257
      }
    },
    current: {
      temperature: 15,
      humidity: 72,
      weather: {
        code: 2,
        description: 'Partly cloudy'
      }
    }
  }
};

// Pattern 1: Direct access (risky - crashes if keys don't exist)
function parseWeatherUnsafe(response) {
  const temp = response.data.current.temperature;
  const desc = response.data.current.weather.description;
  return { temp, desc };
}

// Pattern 2: Safe property access with optional chaining
function parseWeatherSafe(response) {
  const temp = response?.data?.current?.temperature;
  const desc = response?.data?.current?.weather?.description;
  
  if (temp === undefined || desc === undefined) {
    throw new Error('Missing required weather data');
  }
  
  return { temp, desc };
}

// Pattern 3: Destructuring (clean and efficient)
function parseWeatherDestructure(response) {
  const {
    data: {
      location: { name, coordinates: { latitude, longitude } },
      current: { temperature, humidity, weather: { description } }
    }
  } = response;
  
  return {
    location: name,
    lat: latitude,
    lon: longitude,
    temperature,
    humidity,
    description
  };
}

// Pattern 4: Transform and validate
function parseWeatherTransform(response) {
  // Extract nested data
  const { data } = response;
  
  // Validate structure
  if (!data?.location?.name || !data?.current?.temperature) {
    throw new Error('Invalid response structure');
  }
  
  // Transform to application format
  return {
    location: {
      name: data.location.name,
      lat: data.location.coordinates.latitude,
      lon: data.location.coordinates.longitude
    },
    weather: {
      temp: Math.round(data.current.temperature),
      humidity: data.current.humidity,
      description: data.current.weather.description
    }
  };
}


// ============================================================================
// 4. CHAINING MULTIPLE ASYNC REQUESTS
// ============================================================================

// Pattern 1: Sequential requests (one after another)
async function getWeatherSequential(cityName) {
  try {
    // Step 1: Get city coordinates
    const geoResponse = await fetch(
      `https://geo-api.com/search?name=${cityName}`
    );
    const geoData = await geoResponse.json();
    const { latitude, longitude } = geoData.results[0];
    
    // Step 2: Get weather for those coordinates
    const weatherResponse = await fetch(
      `https://weather-api.com/forecast?lat=${latitude}&lon=${longitude}`
    );
    const weatherData = await weatherResponse.json();
    
    // Step 3: Combine results
    return {
      city: cityName,
      coordinates: { latitude, longitude },
      weather: weatherData
    };
  } catch (error) {
    console.error('Error fetching weather:', error);
    throw error;
  }
}

// Pattern 2: Parallel requests (when order doesn't matter)
async function getWeatherAndPollution(lat, lon) {
  try {
    // Make both requests simultaneously
    const [weatherRes, pollutionRes] = await Promise.all([
      fetch(`https://api.openmeteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`),
      fetch(`https://api.waqi.info/feed/geo:${lat};${lon}/?token=TOKEN`)
    ]);
    
    const weather = await weatherRes.json();
    const pollution = await pollutionRes.json();
    
    return { weather, pollution };
  } catch (error) {
    console.error('Error fetching data:', error);
    throw error;
  }
}

// Pattern 3: Retry with exponential backoff
async function fetchWithRetry(url, maxRetries = 3, delayMs = 1000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.warn(`Attempt ${attempt} failed:`, error.message);
      
      // Don't retry on last attempt
      if (attempt === maxRetries) {
        throw error;
      }
      
      // Wait before retrying (exponential backoff)
      const waitTime = delayMs * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
}

// Usage
fetchWithRetry('https://api.example.com/data', 3, 1000);


// ============================================================================
// 5. DYNAMIC RENDERING WITH PARSED JSON
// ============================================================================

// Pattern 1: React component with loading/error states
function WeatherComponent() {
  const [weather, setWeather] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  
  const handleSearch = async (cityName) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/weather?city=${cityName}`);
      
      if (!response.ok) {
        throw new Error('City not found');
      }
      
      const data = await response.json();
      setWeather(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  // Render based on state
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!weather) return <div>Enter a city name</div>;
  
  // Render weather data
  return (
    <div>
      <h2>{weather.location.name}</h2>
      <p>Temperature: {Math.round(weather.current.temperature)}°</p>
      <p>Humidity: {weather.current.humidity}%</p>
      <p>Condition: {weather.current.weather.description}</p>
    </div>
  );
}

// Pattern 2: HTML rendering with template literals
async function renderWeatherHTML(cityName) {
  try {
    const response = await fetch(`/api/weather?city=${cityName}`);
    const weather = await response.json();
    
    // Build HTML with data
    const html = `
      <div class="weather-card">
        <h2>${weather.location.name}</h2>
        <div class="temperature">${Math.round(weather.current.temperature)}°C</div>
        <div class="details">
          <p>Humidity: ${weather.current.humidity}%</p>
          <p>Condition: ${weather.current.weather.description}</p>
          <p>Wind: ${weather.current.wind_speed} km/h</p>
        </div>
      </div>
    `;
    
    document.getElementById('weather-container').innerHTML = html;
  } catch (error) {
    document.getElementById('weather-container').innerHTML = 
      `<div class="error">Error: ${error.message}</div>`;
  }
}

// Pattern 3: Array mapping
function renderForecast(weatherData) {
  if (!weatherData.daily || !Array.isArray(weatherData.daily.time)) {
    return '<p>No forecast available</p>';
  }
  
  const forecastHTML = weatherData.daily.time
    .slice(0, 7) // First 7 days
    .map((date, index) => `
      <div class="forecast-day">
        <div class="date">${date}</div>
        <div class="temp">
          ${Math.round(weatherData.daily.temperature_2m_max[index])}° /
          ${Math.round(weatherData.daily.temperature_2m_min[index])}°
        </div>
      </div>
    `)
    .join('');
  
  return forecastHTML;
}


// ============================================================================
// 6. REQUEST CONFIGURATION PATTERNS
// ============================================================================

// Pattern 1: GET request with query parameters
async function getWeatherGET(city, units = 'metric') {
  const params = new URLSearchParams({
    city,
    units,
    lang: 'en'
  });
  
  const response = await fetch(`/api/weather?${params}`);
  return response.json();
}

// Pattern 2: POST request with body
async function searchWeatherPOST(searchCriteria) {
  const response = await fetch('/api/weather/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(searchCriteria)
  });
  
  return response.json();
}

// Pattern 3: Headers and authentication
async function getWeatherWithAuth(apiKey) {
  const response = await fetch('/api/weather', {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  });
  
  return response.json();
}

// Pattern 4: CORS handling
async function fetchFromCORS(url) {
  try {
    const response = await fetch(url, {
      mode: 'cors',
      headers: {
        'Accept': 'application/json'
      }
    });
    
    return response.json();
  } catch (error) {
    if (error.message.includes('CORS')) {
      console.error('CORS error - API does not allow cross-origin requests');
    }
    throw error;
  }
}


// ============================================================================
// 7. PRACTICAL EXAMPLES
// ============================================================================

// Example 1: Search weather with full error handling
async function searchCity(cityName) {
  // Validate input
  if (!cityName || cityName.trim().length === 0) {
    return { success: false, error: 'Please enter a city name' };
  }
  
  try {
    // Step 1: Geocode city name
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      cityName
    )}&count=1&format=json`;
    
    const geoResponse = await fetch(geoUrl);
    
    if (!geoResponse.ok) {
      throw new Error('Geocoding service unavailable');
    }
    
    const geoData = await geoResponse.json();
    
    // Validate geocoding response
    if (!geoData.results || geoData.results.length === 0) {
      return { success: false, error: `City "${cityName}" not found` };
    }
    
    const location = geoData.results[0];
    
    // Step 2: Get weather
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,humidity_2m,weather_code`;
    
    const weatherResponse = await fetch(weatherUrl);
    
    if (!weatherResponse.ok) {
      throw new Error('Weather service unavailable');
    }
    
    const weatherData = await weatherResponse.json();
    
    // Return combined result
    return {
      success: true,
      data: {
        location: {
          name: location.name,
          country: location.country,
          lat: location.latitude,
          lon: location.longitude
        },
        weather: {
          temperature: Math.round(weatherData.current.temperature_2m),
          humidity: weatherData.current.humidity_2m,
          weatherCode: weatherData.current.weather_code
        }
      }
    };
  } catch (error) {
    console.error('Search error:', error);
    
    return {
      success: false,
      error: error instanceof TypeError
        ? 'Network error - check your internet connection'
        : error.message
    };
  }
}

// Example 2: Cache results with expiration
class WeatherCache {
  constructor(expirationMs = 600000) { // 10 minutes
    this.cache = new Map();
    this.expirationMs = expirationMs;
  }
  
  get(key) {
    const entry = this.cache.get(key);
    
    if (!entry) return null;
    
    // Check expiration
    if (Date.now() - entry.timestamp > this.expirationMs) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.data;
  }
  
  set(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }
  
  clear() {
    this.cache.clear();
  }
}

// Usage
const cache = new WeatherCache();

async function getWeatherCached(city) {
  // Check cache first
  const cached = cache.get(city);
  if (cached) {
    console.log('Using cached data');
    return cached;
  }
  
  // Fetch fresh data
  const result = await searchCity(city);
  
  // Store in cache
  if (result.success) {
    cache.set(city, result.data);
  }
  
  return result;
}

// Example 3: Rate limiting
class RateLimiter {
  constructor(maxRequests = 10, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = [];
  }
  
  async acquire() {
    const now = Date.now();
    
    // Remove old requests outside the window
    this.requests = this.requests.filter(
      time => now - time < this.windowMs
    );
    
    // Check if limit exceeded
    if (this.requests.length >= this.maxRequests) {
      const oldestRequest = this.requests[0];
      const waitTime = this.windowMs - (now - oldestRequest);
      throw new Error(`Rate limit exceeded. Wait ${Math.ceil(waitTime / 1000)}s`);
    }
    
    // Record this request
    this.requests.push(now);
  }
}

// Usage
const limiter = new RateLimiter(10, 60000); // 10 requests per minute

async function getWeatherRateLimited(city) {
  try {
    await limiter.acquire();
    return await searchCity(city);
  } catch (error) {
    return { success: false, error: error.message };
  }
}


// ============================================================================
// 8. TESTING & DEBUGGING
// ============================================================================

// Debug helper - log all network requests
function enableNetworkLogging() {
  const originalFetch = window.fetch;
  
  window.fetch = async function(...args) {
    const [resource, config] = args;
    
    console.log('Fetch:', {
      url: resource,
      method: config?.method || 'GET',
      timestamp: new Date().toISOString()
    });
    
    try {
      const response = await originalFetch(...args);
      console.log('Response:', {
        status: response.status,
        ok: response.ok
      });
      return response;
    } catch (error) {
      console.error('Fetch error:', error.message);
      throw error;
    }
  };
}

// Test API response
async function testAPIResponse() {
  try {
    const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=51.51&longitude=-0.13&current=temperature_2m');
    const data = await response.json();
    
    console.log('API Response Structure:', JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Test failed:', error);
  }
}

// ============================================================================
// END OF CODE PATTERNS
// ============================================================================
