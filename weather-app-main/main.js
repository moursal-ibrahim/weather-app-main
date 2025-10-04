// DOM elements
const searchInput = document.querySelector(".searchInput");
const searchBtn = document.querySelector(".searchbtn");
const cityNameEl = document.querySelector(".cityName");
const countryNameEl = document.querySelector(".countryName");
const dateEl = document.querySelector(".date");
const tempEl = document.querySelector(".temp");
const feelsLikeEl = document.querySelector(".card-feelslike");
const humidityEl = document.querySelector(".card-humidity");
const windEl = document.querySelector(".card-wind");
const precipitationEl = document.querySelector(".card-precipitation");
const dailyForecastEl = document.querySelector(".forecastRow");
const hourlyListEl = document.querySelector(".hourlyList");
const unitsToggle = document.querySelector(".unitsToggle");
const unitsDropdown = document.querySelector(".unitsDropdown");
const dayToggle = document.querySelector(".dayToggle");
const dayDropdown = document.querySelector(".dayDropdown");
const NotFoundEl = document.querySelector(".NoFound");
const weatherPagesEl = document.querySelector(".weatherPages");

// State variables
let selectedUnits = "metric";
let selectedDayIndex = 0;
let coordinates = { lat: null, lon: null };
let weatherData = null;


searchInput.addEventListener("keydown", function(event) {
  if (event.key === "Enter") {
    searchBtn.click();
  }
      searchDropdown.style.display = "none";
});


// Geolocation on load
window.addEventListener("DOMContentLoaded", () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        coordinates.lat = position.coords.latitude;
        coordinates.lon = position.coords.longitude;
        try {
          weatherData = await getWeather(
            coordinates.lat,
            coordinates.lon,
            selectedUnits
          );
          updateUI(weatherData);
        } catch (err) {
          handleApiError(err);
        }
      },
      () => {
        showNullWeather();
      }
    );
  } else {
    showNullWeather();
  }
});

// Set current day on load
const currentDayEl = document.querySelector(".currentDay");
if (currentDayEl) {
  const today = new Date();
  const todayName = today.toLocaleDateString("en-US", { weekday: "long" });
  currentDayEl.textContent = todayName;
}


// Show error page
function showErrorPage() {
  const errorPage = document.querySelector(".ErrorPage");
  if (errorPage) errorPage.style.display = 'flex';   
  if (weatherPagesEl)weatherPagesEl.style.display = 'none'; 
}

// Hide error page
function hideErrorPage() {
  const errorPage = document.querySelector(".ErrorPage");
  if (errorPage) errorPage.style.display = 'none';   
  if (weatherPagesEl) weatherPagesEl.style.display = 'flex';
}



// Handle API errors nicely
function handleApiError(err) {

  if (err.message.includes("City not found")) {
    showNotFound();  
    hideErrorPage();  
  } else {
    hideNotFound(); 
    showErrorPage();  
    
  }
}


// const searchInput = document.querySelector(".searchInput");
const searchDropdown = document.querySelector(".searchDropdown");

searchInput.addEventListener("input", async function() {
  const query = searchInput.value.trim();
  if (!query) {
    searchDropdown.style.display = "none";
    searchDropdown.innerHTML = "";
    return;
  }
  // Fetch city suggestions from Open-Meteo Geocoding API
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.results && data.results.length > 0) {
    searchDropdown.innerHTML = "";
    data.results.forEach(city => {
      const item = document.createElement("div");
      item.className = "suggestionItem";
      item.textContent = `${city.name} ${city.country ? "," + city.country : " "}`;
      item.addEventListener("click", () => {
        searchInput.value = city.name;
        cityNameEl.firstChild.textContent = city.name + ', ';
        countryNameEl.textContent = city.country;
        try {
          const lat = city.latitude;
          const lon = city.longitude;
          coordinates.lat = lat;
          coordinates.lon = lon;
        } catch (err) {
          handleApiError(err);   
          }
        searchBtn.click()
      });
      searchDropdown.appendChild(item);
    });
    searchDropdown.style.display = "block";
  } else {
    searchDropdown.style.display = "none";
    searchDropdown.innerHTML = "";
  }
});

// Hide dropdown when input loses focus
searchInput.addEventListener("blur", () => {
  setTimeout(() => {
    searchDropdown.style.display = "none";
  }, 200);
});

// Geocoding API
async function getCoordinates(city) {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      city
    )}&count=1`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Geocoding request failed");

    const data = await res.json();

    if (data.results && data.results.length > 0) {
      return {
        lat: data.results[0].latitude,
        lon: data.results[0].longitude,
        name: data.results[0].name,
        country: data.results[0].country,
      };
    } else {
      showNotFound();
      hideErrorPage();
      throw new Error("City not found");
    }
  } catch (err) {
    handleApiError(err);
    throw err;
  }
}

// Weather API
async function getWeather(lat, lon, units = "metric") {
  try {
    const tempUnit = units === "imperial" ? "fahrenheit" : "celsius";
    const windUnit = units === "imperial" ? "mph" : "kmh";
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,weathercode,precipitation,wind_speed_10m,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min,weathercode,precipitation_sum&temperature_unit=${tempUnit}&wind_speed_unit=${windUnit}&precipitation_unit=mm&timezone=auto`;

    const res = await fetch(url);
    if (!res.ok) throw new Error("Weather API failed");

    const data = await res.json();
    return data;
  } catch (err) {
    handleApiError(err);
    throw err;
  }
}
// Search functionality
searchBtn.addEventListener('click', async function() {
  const city = searchInput.value.trim();
  if (!city) return;

  try {
    const coords = await getCoordinates(city);
    coordinates.lat = coords.lat;
    coordinates.lon = coords.lon;
    cityNameEl.firstChild.textContent = coords.name + ', ';
    countryNameEl.textContent = coords.country;
    weatherData = await getWeather(coords.lat, coords.lon, selectedUnits);
    updateUI(weatherData);
  } catch (err) {
    handleApiError(err);
  }
});


// Units dropdown
unitsToggle.addEventListener("click", function () {
  unitsDropdown.classList.toggle("open");
});
document.querySelectorAll(".unitsItem").forEach(function (item) {
  item.addEventListener("click", async function () {
    document
      .querySelectorAll(".unitsItem")
      .forEach((i) => i.classList.remove("selected"));
    item.classList.add("selected");
    selectedUnits =
      item.textContent.includes("Fahrenheit") ||
      item.textContent.includes("mph")
        ? "imperial"
        : "metric";
    if (coordinates.lat && coordinates.lon) {
      weatherData = await getWeather(
        coordinates.lat,
        coordinates.lon,
        selectedUnits
      );
      updateUI(weatherData);
    }
    unitsDropdown.classList.remove("open");
  });
});

// Day dropdown
dayToggle.addEventListener("click", function () {
  dayDropdown.classList.toggle("open");
});
document.querySelectorAll(".dayItem").forEach(function (item, idx) {
  item.addEventListener("click", function () {
    document
      .querySelectorAll(".dayItem")
      .forEach((i) => i.classList.remove("selected"));
    item.classList.add("selected");
    selectedDayIndex = idx;
    updateHourlyForecast(weatherData, selectedDayIndex);
    dayDropdown.classList.remove("open");
    currentDayEl.textContent = item.textContent; 
  });
});

// Show "Not Found" message
function showNotFound() {
  weatherPagesEl.style.display = "none";
  NotFoundEl.style.display = "flex";
}

// Hide "Not Found" and show weather
function hideNotFound() {
  NotFoundEl.style.display = "none";
  weatherPagesEl.style.display = "flex";
}

// Helper to show null/placeholder values
function showNullWeather() {
  cityNameEl.textContent = "Unknown";
  countryNameEl.textContent = "";
  dateEl.textContent = "";
  tempEl.textContent = "--";
  feelsLikeEl.textContent = "--";
  humidityEl.textContent = "--";
  windEl.textContent = "--";
  precipitationEl.textContent = "--";
  dailyForecastEl.innerHTML = "";
  hourlyListEl.innerHTML = "";
    showNotFound();
  hideErrorPage();
}

// Update UI with weather data
function updateUI(data) {
  if (!data || !data.current_weather) {
      showNotFound();
    return;
  }

  hideNotFound();

  // Current weather
  tempEl.textContent =
    Math.round(data.current_weather.temperature) +
    (selectedUnits === "imperial" ? "°F" : "°C");
  windEl.textContent =
    Math.round(data.current_weather.windspeed) +
    (selectedUnits === "imperial" ? " mph" : " km/h");

  // Daily forecast
  dailyForecastEl.innerHTML = "";
  if (data.daily && data.daily.time) {
    for (let i = 0; i < data.daily.time.length; i++) {
      const day = new Date(data.daily.time[i]);
      const dayName = day.toLocaleDateString("en-US", { weekday: "short" });
      dailyForecastEl.innerHTML += `
        <div class="forecastCard">
          <p>${dayName}</p>
          <img src="assets/images/icon-sunny.webp" alt="">
          <p>${Math.round(data.daily.temperature_2m_max[i])}° / ${Math.round(
        data.daily.temperature_2m_min[i]
      )}°</p>
        </div>
      `;
    }
  }

  // hourly forecast for selected day
  updateHourlyForecast(data, selectedDayIndex);

  // Location
  feelsLikeEl.textContent = "--";
  humidityEl.textContent = data.hourly
    ? data.hourly.relative_humidity_2m[0] + "%"
    : "--";
  precipitationEl.textContent = data.hourly
    ? data.hourly.precipitation[0] + " mm"
    : "--";

  dateEl.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Update hourly forecast for selected day
function updateHourlyForecast(data, dayIdx) {
  if (!data || !data.hourly || !data.hourly.time) {
    hourlyListEl.innerHTML = "";
    return;
  }
  const now = new Date();
  const dayStart = new Date(data.daily.time[dayIdx]);
  const hours = [];
  for (let i = 0; i < data.hourly.time.length; i++) {
    const hourDate = new Date(data.hourly.time[i]);
    // Check if hourDate is on the selected day and in the future
    if (
      hourDate.getDate() === dayStart.getDate() &&
      hourDate.getMonth() === dayStart.getMonth() &&
      hourDate.getFullYear() === dayStart.getFullYear() &&
      hourDate > now
    ) {
      hours.push({
        time: hourDate,
        temp: data.hourly.temperature_2m[i],
        code: data.hourly.weathercode[i],
        precip: data.hourly.precipitation[i],
      });
    }
  }
  // Limit to next 8 hours
  const nextHours = hours.slice(0, 8);
  hourlyListEl.innerHTML = "";
  nextHours.forEach((hour) => {
    const hourStr = hour.time.toLocaleTimeString("en-US", {
      hour: "numeric",
      hour12: true,
    });
    hourlyListEl.innerHTML += `
      <div class="hourlyCard">
        <img src="assets/images/icon-sunny.webp" alt="">
        <span>${hourStr}</span>
        <span class="hourTemp">${Math.round(hour.temp)}${
      selectedUnits === "imperial" ? "°F" : "°C"
    }</span>
      </div>
    `;
  });
}
    function retryFetch() {
      console.log("retryFetch called");
  const retryBtn = document.querySelector(".retryBtn");
  if (!retryBtn) return;

  hideErrorPage();

  // Try to use last searched city, or fallback to geolocation
  const lastCity = searchInput.value.trim();

  if (lastCity) {
    // Try searching for the last city again
    searchBtn.click();
  } else if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        coordinates.lat = position.coords.latitude;
        coordinates.lon = position.coords.longitude;
        try {
          weatherData = await getWeather(
            coordinates.lat,
            coordinates.lon,
            selectedUnits
          );
          updateUI(weatherData);
        } catch (err) {
          showErrorPage();
        }
      },
      () => {
        showErrorPage();
      }
    );
  } else {
    showErrorPage();
  }
}

const retryBtn = document.querySelector(".retryBtn");
if (retryBtn) {
  retryBtn.addEventListener("click", retryFetch);
}




