import React, { useState, useEffect } from 'react';
import { Search, Wind, Droplets, Thermometer, Sun, Cloud, CloudRain, CloudLightning, Snowflake, Navigation } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const API_WEATHER = 'https://api.open-meteo.com/v1/forecast';

const App = () => {
  const [city, setCity] = useState('Madrid');
  const [searchQuery, setSearchQuery] = useState('');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchWeather = async (cityName) => {
    try {
      setLoading(true);
      setError(null);

      // 1. Geocoding (removed type=city to allow addresses/zip codes)
      const geoRes = await fetch(`${API_GEO}?name=${encodeURIComponent(cityName)}&count=1&language=es&format=json`);
      const geoData = await geoRes.json();

      if (!geoData.results || geoData.results.length === 0) {
        throw new Error('Ciudad no encontrada');
      }

      const { latitude, longitude, name, country } = geoData.results[0];

      // 2. Reverse geocoding to get full address for manual search too
      const reverseRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`);
      const reverseData = await reverseRes.json();

      // 3. Weather
      const weatherRes = await fetch(
        `${API_WEATHER}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`
      );
      const weatherData = await weatherRes.json();

      setWeather({
        name,
        fullAddress: reverseData.display_name,
        country,
        current: weatherData.current,
        daily: weatherData.daily
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleLocation();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      fetchWeather(searchQuery);
      setCity(searchQuery);
    }
  };

  const getWeatherIcon = (code, size = 24) => {
    if (code === 0) return <Sun size={size} className="text-yellow-400" />;
    if (code <= 3) return <Cloud size={size} className="text-gray-300" />;
    if (code <= 67) return <CloudRain size={size} className="text-blue-400" />;
    if (code <= 77) return <Snowflake size={size} className="text-blue-200" />;
    if (code <= 99) return <CloudLightning size={size} className="text-purple-400" />;
    return <Cloud size={size} />;
  };

  const getWeatherDesc = (code) => {
    const codes = {
      0: 'Despejado',
      1: 'Principalmente despejado',
      2: 'Parcialmente nublado',
      3: 'Nublado',
      45: 'Niebla',
      48: 'Niebla con escarcha',
      51: 'Llovizna ligera',
      53: 'Llovizna moderada',
      55: 'Llovizna densa',
      61: 'Lluvia ligera',
      63: 'Lluvia moderada',
      65: 'Lluvia fuerte',
      71: 'Nieve ligera',
      73: 'Nieve moderada',
      75: 'Nieve fuerte',
      95: 'Tormenta',
    };
    return codes[code] || 'Desconocido';
  };

  const handleLocation = () => {
    if (navigator.geolocation) {
      setLoading(true);
      const options = { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 };
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        console.log(`Geolocation success: ${latitude}, ${longitude}`);
        try {
          const res = await fetch(`${API_WEATHER}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`);
          const data = await res.json();

          // Reverse geocoding to get city name
          const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`);
          const geoData = await geoRes.json();
          const addr = geoData.address;
          const cityName = addr.village || addr.town || addr.city || addr.municipality || addr.suburb || addr.neighbourhood || addr.county || 'Tu ubicación';
          const stateName = (addr.state && addr.state !== cityName) ? `, ${addr.state}` : '';
          const fullAddress = geoData.display_name;

          setWeather({
            name: `${cityName}${stateName}`,
            fullAddress: fullAddress,
            country: addr.country_code?.toUpperCase() || '',
            current: data.current,
            daily: data.daily
          });
          setCity(cityName);
        } catch (err) {
          console.error('Error fetching weather for location:', err);
          setError('No se pudo obtener el clima de tu ubicación');
        } finally {
          setLoading(false);
        }
      }, (err) => {
        console.warn('Geolocation failed, falling back to default city', err);
        setError('No se pudo acceder a tu ubicación. Mostrando Madrid por defecto.');
        fetchWeather('Madrid');
        setLoading(false);
      }, options);
    } else {
      fetchWeather('Madrid');
    }
  };

  return (
    <div className="app-container" style={{ backgroundImage: `url('/bg.png')` }}>
      <div className="content">
        <motion.header
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="glass-card"
          style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}
        >
          <div className="logo" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary)' }}>CLIMAX</div>
          <form onSubmit={handleSearch} className="search-container">
            <input
              type="text"
              placeholder="Escribe tu dirección exacta (ej: Ignacio Zaragoza 116, Milpa Alta)..."
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className="search-button" title="Buscar dirección">
              <Search size={20} />
            </button>
            <button type="button" onClick={handleLocation} className="search-button" style={{ background: 'rgba(255,255,255,0.1)' }} title="Usar mi GPS">
              <Navigation size={20} />
            </button>
          </form>
        </motion.header>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass-card"
              style={{ textAlign: 'center', padding: '4rem' }}
            >
              <div className="loader">Cargando clima...</div>
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass-card"
              style={{ textAlign: 'center', color: '#ef4444' }}
            >
              <p>{error}</p>
              <button onClick={() => fetchWeather(city)} className="search-button" style={{ marginTop: '1rem', display: 'inline-flex' }}>
                Reintentar
              </button>
            </motion.div>
          ) : (
            <motion.main
              key="weather"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.5 }}
              className="weather-content"
              style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}
            >
              <section className="glass-card weather-main">
                <div className="temp-display">
                  <h1 className="city-name">{weather.name}, {weather.country}</h1>
                  {weather.fullAddress && (
                    <p style={{ fontSize: '0.85rem', opacity: 0.7, marginBottom: '1rem', maxWidth: '400px' }}>
                      📍 {weather.fullAddress}
                    </p>
                  )}
                  <div className="current-temp">{Math.round(weather.current.temperature_2m)}°C</div>
                  <div className="weather-desc">{getWeatherDesc(weather.current.weather_code)}</div>
                </div>
                <div className="weather-icon-large">
                  {getWeatherIcon(weather.current.weather_code, 120)}
                </div>
              </section>

              <section className="weather-details">
                <div className="glass-card detail-item">
                  <Thermometer className="text-orange-400" />
                  <span className="detail-label">Sensación</span>
                  <span className="detail-value">{Math.round(weather.current.apparent_temperature)}°C</span>
                </div>
                <div className="glass-card detail-item">
                  <Droplets className="text-blue-400" />
                  <span className="detail-label">Humedad</span>
                  <span className="detail-value">{weather.current.relative_humidity_2m}%</span>
                </div>
                <div className="glass-card detail-item">
                  <Wind className="text-teal-400" />
                  <span className="detail-label">Viento</span>
                  <span className="detail-value">{weather.current.wind_speed_10m} km/h</span>
                </div>
              </section>

              <section className="glass-card">
                <h2 style={{ marginBottom: '1.5rem', fontSize: '1.2rem' }}>Pronóstico 7 días</h2>
                <div className="forecast-container">
                  {weather.daily.time.map((time, i) => (
                    <div key={time} className="forecast-item">
                      <span className="forecast-day">
                        {i === 0 ? 'Hoy' : new Date(time).toLocaleDateString('es-ES', { weekday: 'short' })}
                      </span>
                      {getWeatherIcon(weather.daily.weather_code[i], 32)}
                      <div className="forecast-temp">
                        <span style={{ fontWeight: 600 }}>{Math.round(weather.daily.temperature_2m_max[i])}°</span>
                        <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem' }}>{Math.round(weather.daily.temperature_2m_min[i])}°</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </motion.main>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default App;
