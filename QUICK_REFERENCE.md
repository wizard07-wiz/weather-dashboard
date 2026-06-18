# Async JavaScript & REST API - Quick Reference

## 1. FETCH API BASICS

### GET Request
```javascript
const response = await fetch('https://api.example.com/data');
const data = await response.json();
```

### POST Request
```javascript
const response = await fetch('https://api.example.com/data', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ key: 'value' })
});
const data = await response.json();
```

### Check Success
```javascript
if (!response.ok) {
  throw new Error(`HTTP Error: ${response.status}`);
}
```

---

## 2. ASYNC/AWAIT SYNTAX

### Basic Pattern
```javascript
async function getData() {
  try {
    const response = await fetch(url);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error:', error);
  }
}
```

### Wait for Multiple Requests
```javascript
// Sequential (one after another)
const data1 = await fetch(url1).then(r => r.json());
const data2 = await fetch(url2).then(r => r.json());

// Parallel (simultaneously)
const [data1, data2] = await Promise.all([
  fetch(url1).then(r => r.json()),
  fetch(url2).then(r => r.json())
]);
```

---

## 3. ERROR HANDLING

### Catch Network Errors
```javascript
try {
  const response = await fetch(url);
  const data = await response.json();
} catch (error) {
  if (error instanceof TypeError) {
    console.error('Network error');
  } else if (error instanceof SyntaxError) {
    console.error('Invalid JSON response');
  } else {
    console.error('Other error:', error.message);
  }
}
```

### Validate Response
```javascript
const response = await fetch(url);

if (!response.ok) {
  throw new Error(`HTTP ${response.status}`);
}

const data = await response.json();

if (!data.expectedField) {
  throw new Error('Invalid response structure');
}
```

### Timeout
```javascript
const controller = new AbortController();
setTimeout(() => controller.abort(), 5000);

try {
  const response = await fetch(url, { signal: controller.signal });
} catch (error) {
  if (error.name === 'AbortError') {
    console.error('Request timed out');
  }
}
```

---

## 4. JSON PARSING

### Safe Access (Optional Chaining)
```javascript
const temp = data?.current?.temperature;
const humidity = data?.weather?.[0]?.humidity;
```

### Destructuring
```javascript
const { temperature, humidity } = data.current;

// Nested destructuring
const { current: { temperature, humidity } } = data;

// Rename during destructuring
const { temperature: temp, humidity: hum } = data.current;
```

### Array Methods
```javascript
// Map over array
const temps = data.daily.map(day => day.temperature);

// Filter array
const rainy = data.daily.filter(day => day.precipitation > 0);

// Find first match
const tomorrow = data.daily.find(day => day.rain);
```

### Check if Data Exists
```javascript
// ✅ Good - checks before using
if (data?.results?.length > 0) {
  const first = data.results[0];
}

// ❌ Bad - crashes if results is empty
const first = data.results[0];
```

---

## 5. STATE MANAGEMENT (React)

### Loading, Error, Data States
```javascript
const [data, setData] = useState(null);
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);

const fetchData = async () => {
  setLoading(true);
  setError(null);
  
  try {
    const response = await fetch(url);
    const result = await response.json();
    setData(result);
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};

// Conditional rendering
{loading && <div>Loading...</div>}
{error && <div>Error: {error}</div>}
{data && <div>Data: {data.value}</div>}
```

---

## 6. ENCODING & FORMATTING

### URL Parameters
```javascript
// ✅ Proper encoding
const url = new URL('https://api.example.com/search');
url.searchParams.set('city', 'New York');
url.searchParams.set('units', 'metric');
// Result: https://api.example.com/search?city=New+York&units=metric

// Using encodeURIComponent
const city = 'São Paulo';
const url = `https://api.com/search?city=${encodeURIComponent(city)}`;
```

### Numbers
```javascript
Math.round(3.14159);           // 3
(3.14159).toFixed(2);          // "3.14"
Math.round(value * 100) / 100; // Round to 2 decimals
```

### Dates
```javascript
new Date().toISOString();           // "2024-01-15T10:30:00.000Z"
new Date('2024-01-15').toDateString(); // "Mon Jan 15 2024"
```

---

## 7. COMMON APIS (NO AUTH REQUIRED)

### OpenMeteo Weather
```javascript
// Get coordinates from city name
fetch('https://geocoding-api.open-meteo.com/v1/search?name=London')
  .then(r => r.json())
  .then(d => console.log(d.results[0]));

// Get weather for coordinates
fetch('https://api.open-meteo.com/v1/forecast?latitude=51.51&longitude=-0.13&current=temperature_2m,humidity_2m')
  .then(r => r.json())
  .then(d => console.log(d.current));
```

### JSONPlaceholder (Test API)
```javascript
// Get posts
fetch('https://jsonplaceholder.typicode.com/posts')
  .then(r => r.json())
  .then(data => console.log(data));

// Get specific post
fetch('https://jsonplaceholder.typicode.com/posts/1')
  .then(r => r.json())
  .then(data => console.log(data));
```

### REST Countries
```javascript
// Get all countries
fetch('https://restcountries.com/v3.1/all')
  .then(r => r.json())
  .then(data => console.log(data));

// Get specific country
fetch('https://restcountries.com/v3.1/name/india')
  .then(r => r.json())
  .then(data => console.log(data));
```

---

## 8. DEBUGGING TIPS

### Log Response Details
```javascript
const response = await fetch(url);
console.log('Status:', response.status);
console.log('Headers:', response.headers);
console.log('Body:', await response.json());
```

### Pretty Print JSON
```javascript
const data = await response.json();
console.log(JSON.stringify(data, null, 2));
```

### Check Network Requests
```javascript
// Browser DevTools: F12 → Network tab
// See all requests, responses, headers, timing
```

### Validate JSON
```javascript
try {
  JSON.parse(jsonString);
  console.log('Valid JSON');
} catch (e) {
  console.error('Invalid JSON:', e.message);
}
```

---

## 9. COMMON MISTAKES

### ❌ Not checking response.ok
```javascript
// WRONG - doesn't throw on HTTP errors
const data = await fetch(url).then(r => r.json());

// RIGHT
const response = await fetch(url);
if (!response.ok) throw new Error(`HTTP ${response.status}`);
const data = await response.json();
```

### ❌ Floating point errors
```javascript
// WRONG - shows 0.30000000000000004
console.log(0.1 + 0.2);

// RIGHT
console.log(Math.round((0.1 + 0.2) * 100) / 100);
```

### ❌ Accessing missing properties
```javascript
// WRONG - crashes if location is undefined
const city = data.location.city;

// RIGHT
const city = data?.location?.city;
```

### ❌ Not handling timeouts
```javascript
// WRONG - hangs forever if server is down
const data = await fetch(url).then(r => r.json());

// RIGHT - use timeout
const controller = new AbortController();
setTimeout(() => controller.abort(), 5000);
const data = await fetch(url, { signal: controller.signal }).then(r => r.json());
```

---

## 10. PERFORMANCE TIPS

### Parallel Requests
```javascript
// ✅ Fast - requests run simultaneously
await Promise.all([
  fetch(url1).then(r => r.json()),
  fetch(url2).then(r => r.json())
]);

// ❌ Slow - requests run one after another
await fetch(url1).then(r => r.json());
await fetch(url2).then(r => r.json());
```

### Caching
```javascript
const cache = {};

async function getCachedData(url) {
  if (cache[url]) return cache[url];
  
  const data = await fetch(url).then(r => r.json());
  cache[url] = data;
  return data;
}
```

### Debouncing Search
```javascript
let timeout;
const handleSearch = (query) => {
  clearTimeout(timeout);
  timeout = setTimeout(() => {
    fetchData(query);
  }, 300); // Wait 300ms after user stops typing
};
```

---

## 11. QUICK TEMPLATE

```javascript
async function fetchAndDisplay(url, containerId) {
  const container = document.getElementById(containerId);
  
  // Show loading
  container.innerHTML = '<p>Loading...</p>';
  
  try {
    // Fetch
    const response = await fetch(url);
    
    // Validate
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    // Parse
    const data = await response.json();
    
    // Render
    container.innerHTML = `
      <h2>${data.title}</h2>
      <p>${data.description}</p>
    `;
  } catch (error) {
    // Error
    container.innerHTML = `<p>Error: ${error.message}</p>`;
  }
}

fetchAndDisplay('https://api.example.com/data', 'app');
```

---

## 12. RESOURCES

| Topic | Link |
|-------|------|
| MDN Fetch API | https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API |
| MDN Async/Await | https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Asynchronous/Promises |
| Open-Meteo API | https://open-meteo.com |
| JSONPlaceholder | https://jsonplaceholder.typicode.com |
| REST Countries | https://restcountries.com |
| Can I Use (Browser Support) | https://caniuse.com |

---

## Quick Reference Checklist

- [ ] Always check `response.ok` after fetch
- [ ] Always use `await response.json()` to parse JSON
- [ ] Use `try/catch` for error handling
- [ ] Use optional chaining (`?.`) for safe property access
- [ ] Use `Math.round()` for numbers displayed to users
- [ ] Show loading states while fetching
- [ ] Validate API responses have expected data
- [ ] Use `Promise.all()` for parallel requests
- [ ] Set timeouts to prevent hanging requests
- [ ] Log requests in browser DevTools Network tab
