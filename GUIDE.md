# Weather Dashboard: Async JavaScript & REST API Implementation Guide

## Overview
This guide walks through the key concepts demonstrated in the Weather Dashboard, including modern asynchronous JavaScript patterns, REST API integration, error handling, and JSON data parsing.

---

## 1. Modern Asynchronous JavaScript

### Async/Await Pattern
The dashboard uses `async/await` for cleaner, more readable asynchronous code compared to traditional promise chains.

```javascript
// Modern async/await approach
const handleSearch = async (e) => {
  try {
    // Step 1: Get coordinates
    const coordinates = await fetchCityCoordinates(city.trim());
    
    // Step 2: Fetch weather data
    const weatherData = await fetchWeatherData(
      coordinates.latitude,
      coordinates.longitude,
      coordinates.timezone
    );
    
    // Step 3: Process and display
    setWeather(combinedData);
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};
```

**Key Benefits:**
- Reads like synchronous code (top-to-bottom)
- Easier error handling with try/catch
- Better control flow with `finally` blocks
- Avoids "callback hell" and promise chains

---

## 2. Fetch API Fundamentals

### Making HTTP Requests

```javascript
const fetchCityCoordinates = async (cityName) => {
  // Build URL with query parameters
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    cityName
  )}&count=1&language=en&format=json`;
  
  // Make HTTP GET request
  const response = await fetch(url);
  
  // Always check response status
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  // Parse JSON response
  const data = await response.json();
  return data;
};
```

**Important Steps:**
1. **Build the URL** - Properly encode parameters with `encodeURIComponent()`
2. **Check response status** - `response.ok` confirms successful (200-299) HTTP status
3. **Parse the response** - Use `.json()` to convert response body to JavaScript object
4. **Handle the data** - Extract needed fields from the parsed object

---

## 3. Comprehensive Error Handling

The dashboard implements multiple layers of error handling:

### Network Errors
```javascript
catch (err) {
  throw new Error(
    err instanceof TypeError
      ? 'Network error: Unable to reach the geocoding service. Check your internet connection.'
      : err.message
  );
}
```

**Why this matters:**
- `TypeError` typically indicates network failure (unreachable server, no internet)
- User gets actionable error message instead of cryptic "TypeError"

### HTTP Errors
```javascript
if (!response.ok) {
  throw new Error(`HTTP error! status: ${response.status}`);
}
```

**Status codes to know:**
- `200-299`: Success
- `400-499`: Client errors (bad request, not found)
- `500-599`: Server errors (temporarily unavailable)

### Data Validation Errors
```javascript
if (!data.results || data.results.length === 0) {
  throw new Error(`City "${cityName}" not found. Please try another search.`);
}
```

**User-friendly validation:**
- Checks that expected data exists before using it
- Provides context-specific error messages

---

## 4. Parsing Nested JSON Objects

Real-world APIs return complex nested structures. The dashboard extracts needed data:

```javascript
// API Response Structure (nested JSON)
{
  "results": [
    {
      "name": "London",
      "country": "United Kingdom",
      "latitude": 51.5085,
      "longitude": -0.1257,
      "timezone": "Europe/London"
    }
  ]
}

// Extraction Code
const result = data.results[0]; // Access array element
const { latitude, longitude, name, country, timezone } = result; // Destructure

// Reconstruct as needed
return {
  latitude: result.latitude,
  longitude: result.longitude,
  name: result.name,
  country: result.country,
  timezone: result.timezone,
};
```

### Key Patterns:
- **Array access**: `data.results[0]` gets first element
- **Destructuring**: Extract specific properties cleanly
- **Restructuring**: Create new objects with selected fields

---

## 5. Chaining Multiple API Calls

The dashboard demonstrates sequential API requests:

```javascript
const handleSearch = async (e) => {
  try {
    // First API call: Geocoding (city name → coordinates)
    const coordinates = await fetchCityCoordinates(city.trim());
    
    // Second API call: Weather (coordinates → weather data)
    const weatherData = await fetchWeatherData(
      coordinates.latitude,
      coordinates.longitude,
      coordinates.timezone
    );
    
    // Combine results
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
    setError(err.message);
  }
};
```

**Workflow:**
1. User enters city name
2. First request: Get coordinates for that city
3. Second request: Get weather for those coordinates
4. Combine results into single object
5. Update UI with complete data

---

## 6. Dynamic JSON Rendering

Convert parsed JSON data into user-facing UI:

```javascript
{weather && !loading && (
  <div>
    {/* Extract and display nested values */}
    <h2>{weather.location.name}, {weather.location.country}</h2>
    
    {/* Format numbers */}
    <div>{Math.round(weather.temperature_2m)}°</div>
    
    {/* Map codes to descriptions */}
    {weather && getWeatherDescription(weather.weather_code)}
    
    {/* Display multiple metrics */}
    <div>
      <p>Humidity: {weather.relative_humidity_2m}%</p>
      <p>Wind Speed: {Math.round(weather.wind_speed_10m)} km/h</p>
      <p>Wind Direction: {Math.round(weather.wind_direction_10m)}°</p>
    </div>
  </div>
)}
```

**Considerations:**
- **Check existence**: Use conditional rendering (`&&` operator)
- **Format numbers**: Use `Math.round()` to avoid floating-point artifacts
- **Map codes**: Convert API codes (like weather codes) to human-readable text
- **Show/hide loading**: Display different UI based on data availability

---

## 7. State Management with Loading & Error States

Proper user feedback requires tracking request status:

```javascript
const [weather, setWeather] = useState(null);
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);

const handleSearch = async (e) => {
  setLoading(true);      // Show loading indicator
  setError(null);        // Clear previous errors
  setWeather(null);      // Clear previous data
  
  try {
    // ... API calls ...
    setWeather(completeWeather);  // Success
  } catch (err) {
    setError(err.message);         // Show error
  } finally {
    setLoading(false);             // Hide loading
  }
};
```

**UI States:**
- **Loading**: Show spinner, disable inputs
- **Error**: Display red error box with message
- **Success**: Show weather data
- **Empty**: Show placeholder when nothing loaded yet

---

## 8. Search History with Local State

The dashboard maintains a search history for convenience:

```javascript
const [searchHistory, setSearchHistory] = useState([]);

// After successful search
setSearchHistory((prev) =>
  // New search at start, remove duplicates, keep last 5
  [newEntry, ...prev.filter((item) => item !== newEntry)].slice(0, 5)
);

// Click handler for history
const handleHistoryClick = async (historyCity) => {
  setCity(historyCity.split(',')[0].trim());
  // ... fetch and display weather ...
};
```

**Benefits:**
- Users can quickly re-search previous locations
- Deduplication prevents repeats
- Limited to 5 entries to avoid clutter

---

## 9. Free APIs Used

### OpenMeteo Geocoding API
- **Purpose**: Convert city names to coordinates
- **Endpoint**: `https://geocoding-api.open-meteo.com/v1/search`
- **No authentication required**
- **Rate limits**: Generous for non-commercial use

```
GET https://geocoding-api.open-meteo.com/v1/search?name=London&count=1&language=en&format=json
```

### OpenMeteo Weather API
- **Purpose**: Get current weather for any coordinates
- **Endpoint**: `https://api.open-meteo.com/v1/forecast`
- **No authentication required**
- **Supports**: temperature, humidity, wind, weather codes

```
GET https://api.open-meteo.com/v1/forecast?latitude=51.51&longitude=-0.13&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m
```

---

## 10. Common Issues & Solutions

### Issue: Floating-Point Math Errors
```javascript
// ❌ Bad: Shows 7.700000000000001
{weather.wind_speed_10m * 1.1}

// ✅ Good: Shows 8 (rounded)
{Math.round(weather.wind_speed_10m * 1.1)}
```

### Issue: Empty API Responses
```javascript
// ❌ Bad: Crashes if results array is empty
const result = data.results[0];

// ✅ Good: Check before accessing
if (!data.results || data.results.length === 0) {
  throw new Error('City not found');
}
```

### Issue: Slow Network Requests
```javascript
// Always show loading state
{loading && <div>Loading...</div>}

// Disable inputs during requests
<input disabled={loading} />

// Prevent multiple submissions
<button disabled={loading}>Search</button>
```

### Issue: CORS Errors
```javascript
// Most modern APIs support CORS for fetch requests
// If you get CORS error, either:
// 1. Check API documentation for CORS support
// 2. Use a CORS proxy (cors-anywhere.herokuapp.com) - not recommended for production
// 3. Switch to an API with CORS enabled
```

---

## 11. How to Extend This Project

### Add Weather Forecast
```javascript
// Modify the weather API call
const weatherData = await fetchWeatherData(
  latitude, 
  longitude,
  // Add daily forecast
  `daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum`
);
```

### Add Multiple Units
```javascript
// Add temperature unit selector
const [tempUnit, setTempUnit] = useState('celsius');

const url = `...&temperature_unit=${tempUnit === 'celsius' ? 'celsius' : 'fahrenheit'}`;
```

### Add Favorites
```javascript
// Save/load from localStorage
const saveFavorite = (location) => {
  const saved = JSON.parse(localStorage.getItem('favorites') || '[]');
  localStorage.setItem('favorites', JSON.stringify([...saved, location]));
};

const loadFavorites = () => {
  return JSON.parse(localStorage.getItem('favorites') || '[]');
};
```

### Add Weather Alerts
```javascript
// Check for severe weather
if (weatherCode >= 95) {
  // Show alert banner
  <div>⚠️ Severe weather warning</div>
}
```

---

## Key Takeaways

✅ **Async/Await**: Use for cleaner asynchronous code  
✅ **Error Handling**: Implement multiple layers (network, HTTP, data)  
✅ **JSON Parsing**: Extract nested data with care and validation  
✅ **State Management**: Track loading, error, and data states  
✅ **User Feedback**: Show loading indicators and error messages  
✅ **API Integration**: Understand endpoints, parameters, and response structure  
✅ **Testing**: Always check API responses before using data

---

## Resources

- **MDN Fetch API**: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
- **MDN Async/Await**: https://developer.mozilla.org/en-US/docs/Learn_web_development/Asynchronous/Promises/async_await
- **Open-Meteo Documentation**: https://open-meteo.com
- **JSON Validation**: Use tools like jsonlint.com to validate API responses
