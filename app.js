// Weather App JavaScript - Real-time Weather Updates
class WeatherApp {
    constructor() {
        this.apiKey = null; // Using OpenWeatherMap API (free tier)
        this.currentCity = 'London'; // Default city
        this.refreshInterval = null;
        this.refreshTime = 5 * 60 * 1000; // 5 minutes in milliseconds
        
        // DOM elements
        this.elements = {
            cityInput: document.getElementById('cityInput'),
            searchBtn: document.getElementById('searchBtn'),
            locationBtn: document.getElementById('locationBtn'),
            refreshBtn: document.getElementById('refreshBtn'),
            loadingSpinner: document.getElementById('loadingSpinner'),
            errorMessage: document.getElementById('errorMessage'),
            errorText: document.getElementById('errorText'),
            weatherDisplay: document.getElementById('weatherDisplay'),
            weatherIcon: document.getElementById('weatherIcon'),
            temperature: document.getElementById('temperature'),
            weatherDescription: document.getElementById('weatherDescription'),
            cityName: document.getElementById('cityName'),
            visibility: document.getElementById('visibility'),
            humidity: document.getElementById('humidity'),
            windSpeed: document.getElementById('windSpeed'),
            feelsLike: document.getElementById('feelsLike'),
            hourlyForecast: document.getElementById('hourlyForecast'),
            lastUpdated: document.getElementById('lastUpdated')
        };
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.loadWeatherData(this.currentCity);
        this.startAutoRefresh();
    }
    
    bindEvents() {
        // Search functionality
        this.elements.searchBtn.addEventListener('click', () => this.handleSearch());
        this.elements.cityInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });
        
        // Location button
        this.elements.locationBtn.addEventListener('click', () => this.getCurrentLocation());
        
        // Refresh button
        this.elements.refreshBtn.addEventListener('click', () => this.refreshWeather());
        
        // Auto-refresh when page becomes visible
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                this.refreshWeather();
            }
        });
    }
    
    async handleSearch() {
        const city = this.elements.cityInput.value.trim();
        if (city) {
            this.currentCity = city;
            await this.loadWeatherData(city);
            this.elements.cityInput.value = '';
        }
    }
    
    async getCurrentLocation() {
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by this browser.');
            return;
        }
        
        this.showLoading();
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await this.loadWeatherDataByCoords(latitude, longitude);
            },
            (error) => {
                this.showError('Unable to retrieve your location. Please try searching for a city instead.');
                console.error('Geolocation error:', error);
            }
        );
    }
    
    async loadWeatherData(city) {
        try {
            this.showLoading();
            this.hideError();
            
            // Using OpenWeatherMap API (free tier)
            const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=demo&units=metric`);
            
            if (!response.ok) {
                throw new Error(`City not found: ${city}`);
            }
            
            const data = await response.json();
            await this.displayWeatherData(data);
            
        } catch (error) {
            console.error('Weather API error:', error);
            this.showError(`Failed to load weather data for ${city}. Please try another city.`);
        }
    }
    
    async loadWeatherDataByCoords(lat, lon) {
        try {
            this.showLoading();
            this.hideError();
            
            const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=demo&units=metric`);
            
            if (!response.ok) {
                throw new Error('Failed to fetch weather data');
            }
            
            const data = await response.json();
            await this.displayWeatherData(data);
            
        } catch (error) {
            console.error('Weather API error:', error);
            this.showError('Failed to load weather data for your location.');
        }
    }
    
    async displayWeatherData(data) {
        try {
            // Update main weather display
            this.elements.weatherIcon.className = this.getWeatherIcon(data.weather[0].icon);
            this.elements.temperature.textContent = `${Math.round(data.main.temp)}°C`;
            this.elements.weatherDescription.textContent = data.weather[0].description;
            this.elements.cityName.textContent = `${data.name}, ${data.sys.country}`;
            
            // Update weather details
            this.elements.visibility.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
            this.elements.humidity.textContent = `${data.main.humidity}%`;
            this.elements.windSpeed.textContent = `${(data.wind.speed * 3.6).toFixed(1)} km/h`;
            this.elements.feelsLike.textContent = `${Math.round(data.main.feels_like)}°C`;
            
            // Update last updated time
            this.elements.lastUpdated.textContent = new Date().toLocaleTimeString();
            
            // Load hourly forecast
            await this.loadHourlyForecast(data.coord.lat, data.coord.lon);
            
            // Show weather display
            this.hideLoading();
            this.elements.weatherDisplay.classList.remove('d-none');
            
        } catch (error) {
            console.error('Error displaying weather data:', error);
            this.showError('Error displaying weather data.');
        }
    }
    
    async loadHourlyForecast(lat, lon) {
        try {
            const response = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=demo&units=metric`);
            
            if (!response.ok) {
                throw new Error('Failed to fetch forecast data');
            }
            
            const data = await response.json();
            this.displayHourlyForecast(data.list.slice(0, 8)); // Next 8 hours
            
        } catch (error) {
            console.error('Forecast API error:', error);
            // Don't show error for forecast, just log it
        }
    }
    
    displayHourlyForecast(hourlyData) {
        const container = this.elements.hourlyForecast;
        container.innerHTML = '';
        
        hourlyData.forEach(item => {
            const hourElement = document.createElement('div');
            hourElement.className = 'hourly-item';
            
            const time = new Date(item.dt * 1000);
            const timeString = time.toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                hour12: true 
            });
            
            hourElement.innerHTML = `
                <div class="hourly-time">${timeString}</div>
                <div class="hourly-icon">
                    <i class="${this.getWeatherIcon(item.weather[0].icon)}"></i>
                </div>
                <div class="hourly-temp">${Math.round(item.main.temp)}°C</div>
            `;
            
            container.appendChild(hourElement);
        });
    }
    
    getWeatherIcon(iconCode) {
        const iconMap = {
            '01d': 'fas fa-sun',           // clear sky day
            '01n': 'fas fa-moon',          // clear sky night
            '02d': 'fas fa-cloud-sun',     // few clouds day
            '02n': 'fas fa-cloud-moon',    // few clouds night
            '03d': 'fas fa-cloud',         // scattered clouds
            '03n': 'fas fa-cloud',
            '04d': 'fas fa-cloud',         // broken clouds
            '04n': 'fas fa-cloud',
            '09d': 'fas fa-cloud-rain',    // shower rain
            '09n': 'fas fa-cloud-rain',
            '10d': 'fas fa-cloud-sun-rain', // rain day
            '10n': 'fas fa-cloud-moon-rain', // rain night
            '11d': 'fas fa-bolt',          // thunderstorm
            '11n': 'fas fa-bolt',
            '13d': 'fas fa-snowflake',     // snow
            '13n': 'fas fa-snowflake',
            '50d': 'fas fa-smog',          // mist
            '50n': 'fas fa-smog'
        };
        
        return iconMap[iconCode] || 'fas fa-cloud';
    }
    
    showLoading() {
        this.elements.loadingSpinner.classList.remove('d-none');
        this.elements.weatherDisplay.classList.add('d-none');
        this.elements.errorMessage.classList.add('d-none');
    }
    
    hideLoading() {
        this.elements.loadingSpinner.classList.add('d-none');
    }
    
    showError(message) {
        this.elements.errorText.textContent = message;
        this.elements.errorMessage.classList.remove('d-none');
        this.elements.weatherDisplay.classList.add('d-none');
        this.hideLoading();
    }
    
    hideError() {
        this.elements.errorMessage.classList.add('d-none');
    }
    
    async refreshWeather() {
        if (this.currentCity) {
            await this.loadWeatherData(this.currentCity);
        }
    }
    
    startAutoRefresh() {
        // Clear existing interval
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }
        
        // Set new interval
        this.refreshInterval = setInterval(() => {
            this.refreshWeather();
        }, this.refreshTime);
    }
    
    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }
}

// Alternative weather API implementation using Open-Meteo (free, no API key required)
class WeatherAppOpenMeteo {
    constructor() {
        this.currentCity = 'London';
        this.refreshInterval = null;
        this.refreshTime = 5 * 60 * 1000; // 5 minutes
        
        // DOM elements
        this.elements = {
            cityInput: document.getElementById('cityInput'),
            searchBtn: document.getElementById('searchBtn'),
            locationBtn: document.getElementById('locationBtn'),
            refreshBtn: document.getElementById('refreshBtn'),
            loadingSpinner: document.getElementById('loadingSpinner'),
            errorMessage: document.getElementById('errorMessage'),
            errorText: document.getElementById('errorText'),
            weatherDisplay: document.getElementById('weatherDisplay'),
            weatherIcon: document.getElementById('weatherIcon'),
            temperature: document.getElementById('temperature'),
            weatherDescription: document.getElementById('weatherDescription'),
            cityName: document.getElementById('cityName'),
            visibility: document.getElementById('visibility'),
            humidity: document.getElementById('humidity'),
            windSpeed: document.getElementById('windSpeed'),
            feelsLike: document.getElementById('feelsLike'),
            hourlyForecast: document.getElementById('hourlyForecast'),
            lastUpdated: document.getElementById('lastUpdated')
        };
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.loadWeatherData(this.currentCity);
        this.startAutoRefresh();
    }
    
    bindEvents() {
        this.elements.searchBtn.addEventListener('click', () => this.handleSearch());
        this.elements.cityInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });
        
        this.elements.locationBtn.addEventListener('click', () => this.getCurrentLocation());
        this.elements.refreshBtn.addEventListener('click', () => this.refreshWeather());
        
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                this.refreshWeather();
            }
        });
    }
    
    async handleSearch() {
        const city = this.elements.cityInput.value.trim();
        if (city) {
            this.currentCity = city;
            await this.loadWeatherData(city);
            this.elements.cityInput.value = '';
        }
    }
    
    async getCurrentLocation() {
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by this browser.');
            return;
        }
        
        this.showLoading();
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await this.loadWeatherDataByCoords(latitude, longitude);
            },
            (error) => {
                this.showError('Unable to retrieve your location. Please try searching for a city instead.');
                console.error('Geolocation error:', error);
            }
        );
    }
    
    async loadWeatherData(city) {
        try {
            this.showLoading();
            this.hideError();
            
            // First, get coordinates for the city using geocoding
            const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
            
            if (!geoResponse.ok) {
                throw new Error(`City not found: ${city}`);
            }
            
            const geoData = await geoResponse.json();
            
            if (!geoData.results || geoData.results.length === 0) {
                throw new Error(`City not found: ${city}`);
            }
            
            const { latitude, longitude, name, country } = geoData.results[0];
            
            // Then get weather data
            const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,visibility&hourly=temperature_2m,weather_code&timezone=auto`);
            
            if (!weatherResponse.ok) {
                throw new Error('Failed to fetch weather data');
            }
            
            const weatherData = await weatherResponse.json();
            
            await this.displayWeatherData(weatherData, name, country);
            
        } catch (error) {
            console.error('Weather API error:', error);
            this.showError(`Failed to load weather data for ${city}. Please try another city.`);
        }
    }
    
    async loadWeatherDataByCoords(lat, lon) {
        try {
            this.showLoading();
            this.hideError();
            
            const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,visibility&hourly=temperature_2m,weather_code&timezone=auto`);
            
            if (!response.ok) {
                throw new Error('Failed to fetch weather data');
            }
            
            const data = await response.json();
            
            // Get city name from reverse geocoding
            const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&count=1&language=en&format=json`);
            let cityName = 'Current Location';
            let country = '';
            
            if (geoResponse.ok) {
                const geoData = await geoResponse.json();
                if (geoData.results && geoData.results.length > 0) {
                    cityName = geoData.results[0].name;
                    country = geoData.results[0].country;
                }
            }
            
            await this.displayWeatherData(data, cityName, country);
            
        } catch (error) {
            console.error('Weather API error:', error);
            this.showError('Failed to load weather data for your location.');
        }
    }
    
    async displayWeatherData(data, cityName, country) {
        try {
            const current = data.current;
            
            // Update main weather display
            this.elements.weatherIcon.className = this.getWeatherIcon(current.weather_code);
            this.elements.temperature.textContent = `${Math.round(current.temperature_2m)}°C`;
            this.elements.weatherDescription.textContent = this.getWeatherDescription(current.weather_code);
            this.elements.cityName.textContent = `${cityName}${country ? `, ${country}` : ''}`;
            
            // Update weather details
            this.elements.visibility.textContent = `${(current.visibility / 1000).toFixed(1)} km`;
            this.elements.humidity.textContent = `${Math.round(current.relative_humidity_2m)}%`;
            this.elements.windSpeed.textContent = `${(current.wind_speed_10m * 3.6).toFixed(1)} km/h`;
            this.elements.feelsLike.textContent = `${Math.round(current.apparent_temperature)}°C`;
            
            // Update last updated time
            this.elements.lastUpdated.textContent = new Date().toLocaleTimeString();
            
            // Display hourly forecast
            this.displayHourlyForecast(data.hourly);
            
            // Show weather display
            this.hideLoading();
            this.elements.weatherDisplay.classList.remove('d-none');
            
        } catch (error) {
            console.error('Error displaying weather data:', error);
            this.showError('Error displaying weather data.');
        }
    }
    
    displayHourlyForecast(hourlyData) {
        const container = this.elements.hourlyForecast;
        container.innerHTML = '';
        
        // Show next 8 hours
        for (let i = 0; i < 8; i++) {
            const hourElement = document.createElement('div');
            hourElement.className = 'hourly-item';
            
            const time = new Date(hourlyData.time[i]);
            const timeString = time.toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                hour12: true 
            });
            
            hourElement.innerHTML = `
                <div class="hourly-time">${timeString}</div>
                <div class="hourly-icon">
                    <i class="${this.getWeatherIcon(hourlyData.weather_code[i])}"></i>
                </div>
                <div class="hourly-temp">${Math.round(hourlyData.temperature_2m[i])}°C</div>
            `;
            
            container.appendChild(hourElement);
        }
    }
    
    getWeatherIcon(weatherCode) {
        // WMO Weather interpretation codes
        const iconMap = {
            0: 'fas fa-sun',           // Clear sky
            1: 'fas fa-sun',           // Mainly clear
            2: 'fas fa-cloud-sun',     // Partly cloudy
            3: 'fas fa-cloud',         // Overcast
            45: 'fas fa-smog',         // Fog
            48: 'fas fa-smog',         // Depositing rime fog
            51: 'fas fa-cloud-rain',   // Light drizzle
            53: 'fas fa-cloud-rain',   // Moderate drizzle
            55: 'fas fa-cloud-rain',   // Dense drizzle
            61: 'fas fa-cloud-rain',   // Slight rain
            63: 'fas fa-cloud-rain',   // Moderate rain
            65: 'fas fa-cloud-rain',   // Heavy rain
            71: 'fas fa-snowflake',    // Slight snow fall
            73: 'fas fa-snowflake',    // Moderate snow fall
            75: 'fas fa-snowflake',    // Heavy snow fall
            77: 'fas fa-snowflake',    // Snow grains
            80: 'fas fa-cloud-rain',   // Slight rain showers
            81: 'fas fa-cloud-rain',   // Moderate rain showers
            82: 'fas fa-cloud-rain',   // Violent rain showers
            85: 'fas fa-snowflake',    // Slight snow showers
            86: 'fas fa-snowflake',    // Heavy snow showers
            95: 'fas fa-bolt',         // Thunderstorm
            96: 'fas fa-bolt',         // Thunderstorm with slight hail
            99: 'fas fa-bolt'          // Thunderstorm with heavy hail
        };
        
        return iconMap[weatherCode] || 'fas fa-cloud';
    }
    
    getWeatherDescription(weatherCode) {
        const descriptionMap = {
            0: 'Clear sky',
            1: 'Mainly clear',
            2: 'Partly cloudy',
            3: 'Overcast',
            45: 'Fog',
            48: 'Depositing rime fog',
            51: 'Light drizzle',
            53: 'Moderate drizzle',
            55: 'Dense drizzle',
            61: 'Slight rain',
            63: 'Moderate rain',
            65: 'Heavy rain',
            71: 'Slight snow fall',
            73: 'Moderate snow fall',
            75: 'Heavy snow fall',
            77: 'Snow grains',
            80: 'Slight rain showers',
            81: 'Moderate rain showers',
            82: 'Violent rain showers',
            85: 'Slight snow showers',
            86: 'Heavy snow showers',
            95: 'Thunderstorm',
            96: 'Thunderstorm with slight hail',
            99: 'Thunderstorm with heavy hail'
        };
        
        return descriptionMap[weatherCode] || 'Unknown';
    }
    
    showLoading() {
        this.elements.loadingSpinner.classList.remove('d-none');
        this.elements.weatherDisplay.classList.add('d-none');
        this.elements.errorMessage.classList.add('d-none');
    }
    
    hideLoading() {
        this.elements.loadingSpinner.classList.add('d-none');
    }
    
    showError(message) {
        this.elements.errorText.textContent = message;
        this.elements.errorMessage.classList.remove('d-none');
        this.elements.weatherDisplay.classList.add('d-none');
        this.hideLoading();
    }
    
    hideError() {
        this.elements.errorMessage.classList.add('d-none');
    }
    
    async refreshWeather() {
        if (this.currentCity) {
            await this.loadWeatherData(this.currentCity);
        }
    }
    
    startAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }
        
        this.refreshInterval = setInterval(() => {
            this.refreshWeather();
        }, this.refreshTime);
    }
    
    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }
}

// Initialize the weather app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Use Open-Meteo API (free, no API key required)
    new WeatherAppOpenMeteo();
});

// Service Worker for offline functionality (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
                console.log('SW registered: ', registration);
            })
            .catch((registrationError) => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
