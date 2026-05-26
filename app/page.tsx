"use client";

import { useState, useCallback, useEffect, useRef } from "react";

interface WeatherDay {
  date: string;
  tempMax: number;
  tempMin: number;
  weatherCode: number;
}

interface WeatherData {
  city: string;
  country: string;
  currentTemp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  forecast: WeatherDay[];
}

const WEATHER_ICONS: Record<number, string> = {
  0: "☀️", 1: "🌤️", 2: "⛅", 3: "☁️", 45: "🌫️", 48: "🌫️",
  51: "🌦️", 53: "🌦️", 55: "🌦️", 61: "🌧️", 63: "🌧️", 65: "🌧️",
  71: "🌨️", 73: "🌨️", 75: "🌨️", 80: "🌦️", 81: "🌦️", 82: "🌧️",
  95: "⛈️", 96: "⛈️", 99: "⛈️",
};

function getWeatherEmoji(code: number): string {
  return WEATHER_ICONS[code] || "🌡️";
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [suggestions, setSuggestions] = useState<Array<{ name: string; country: string; lat: number; lon: number }>>([]);

  const searchCities = useCallback(async (q: string) => {
    if (q.length < 2) { setSuggestions([]); return; }
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en`
      );
      const data = await res.json();
      setSuggestions(data.results || []);
    } catch {
      setSuggestions([]);
    }
  }, []);

  const handleInput = (val: string) => {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchCities(val), 300);
  };

  const fetchWeather = async (lat: number, lon: number, name: string, country: string) => {
    setLoading(true);
    setError("");
    setSuggestions([]);
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weather_code&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,apparent_temperature&timezone=auto&forecast_days=6`
      );
      const d = await res.json();
      const forecast: WeatherDay[] = d.daily.time.slice(0, 5).map((t: string, i: number) => ({
        date: t,
        tempMax: Math.round(d.daily.temperature_2m_max[i]),
        tempMin: Math.round(d.daily.temperature_2m_min[i]),
        weatherCode: d.daily.weather_code[i],
      }));
      setWeather({
        city: name,
        country,
        currentTemp: Math.round(d.current.temperature_2m),
        feelsLike: Math.round(d.current.apparent_temperature),
        humidity: d.current.relative_humidity_2m,
        windSpeed: Math.round(d.current.wind_speed_10m),
        weatherCode: d.current.weather_code,
        forecast,
      });
    } catch {
      setError("Failed to load weather. Try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(39.9042, 116.4074, "Beijing", "CN");
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-8 sm:py-16">
      <div className="w-full max-w-lg">
        <h1 className="text-2xl sm:text-3xl font-bold text-center mb-2">Weather Dashboard</h1>
        <p className="text-sm text-zinc-500 text-center mb-8">Search any city for real-time weather</p>

        <div className="relative mb-6">
          <input
            type="text"
            value={query}
            onChange={(e) => handleInput(e.target.value)}
            placeholder="Search city..."
            className="w-full px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-base"
          />
          {suggestions.length > 0 && (
            <div className="absolute top-full mt-1 w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl overflow-hidden shadow-lg z-10">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  className="w-full text-left px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors flex justify-between"
                  onClick={() => { fetchWeather(s.lat, s.lon, s.name, s.country); setQuery(""); }}
                >
                  <span className="font-medium">{s.name}</span>
                  <span className="text-zinc-400 text-sm">{s.country}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {loading && (
          <div className="text-center py-12 text-zinc-400 animate-pulse">Loading weather data...</div>
        )}

        {error && (
          <div className="text-center py-8 text-red-500">{error}</div>
        )}

        {weather && !loading && (
          <>
            <div className="bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl p-6 text-white mb-6">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-lg font-semibold opacity-90">{weather.city}, {weather.country}</h2>
                <span className="text-4xl">{getWeatherEmoji(weather.weatherCode)}</span>
              </div>
              <div className="text-5xl font-bold mb-4">{weather.currentTemp}°C</div>
              <p className="text-sm opacity-80">Feels like {weather.feelsLike}°C</p>
              <div className="flex gap-6 mt-3 text-sm opacity-80">
                <span>💧 {weather.humidity}%</span>
                <span>💨 {weather.windSpeed} km/h</span>
              </div>
            </div>

            <h3 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-3">5-Day Forecast</h3>
            <div className="flex flex-col gap-2">
              {weather.forecast.map((day, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3"
                >
                  <span className="text-sm font-medium w-28">{formatDate(day.date)}</span>
                  <span className="text-xl">{getWeatherEmoji(day.weatherCode)}</span>
                  <span className="text-sm font-medium w-20 text-right">
                    <span className="text-zinc-500">{day.tempMin}°</span>
                    <span className="mx-1 text-zinc-300">/</span>
                    <span>{day.tempMax}°</span>
                  </span>
                </div>
              ))}
            </div>

            <p className="text-center text-xs text-zinc-400 mt-6">
              Built by <a href="https://devfolio-silk-two.vercel.app" className="text-cyan-500 hover:underline">Tingting Li</a> · Powered by Open-Meteo
            </p>
          </>
        )}
      </div>
    </div>
  );
}
