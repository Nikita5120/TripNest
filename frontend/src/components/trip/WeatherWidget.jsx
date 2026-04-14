import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  FaCloudSun, FaSun, FaCloud, FaCloudRain, FaSnowflake, 
  FaBolt, FaWind, FaTint, FaThermometerHalf 
} from 'react-icons/fa'
import api from '../../services/api'

const getWeatherIcon = (weatherCode, size = 'text-4xl') => {
  // Weather codes from OpenWeather API
  if (weatherCode >= 200 && weatherCode < 300) return <FaBolt className={`${size} text-yellow-500`} />
  if (weatherCode >= 300 && weatherCode < 600) return <FaCloudRain className={`${size} text-blue-500`} />
  if (weatherCode >= 600 && weatherCode < 700) return <FaSnowflake className={`${size} text-blue-300`} />
  if (weatherCode >= 700 && weatherCode < 800) return <FaWind className={`${size} text-gray-500`} />
  if (weatherCode === 800) return <FaSun className={`${size} text-yellow-400`} />
  if (weatherCode > 800) return <FaCloud className={`${size} text-gray-400`} />
  return <FaCloudSun className={`${size} text-yellow-500`} />
}

const getBackgroundGradient = (weatherCode) => {
  if (weatherCode >= 200 && weatherCode < 300) return 'from-gray-700 to-gray-900' // Thunderstorm
  if (weatherCode >= 300 && weatherCode < 600) return 'from-blue-400 to-blue-600' // Rain
  if (weatherCode >= 600 && weatherCode < 700) return 'from-blue-200 to-blue-400' // Snow
  if (weatherCode === 800) return 'from-yellow-300 to-orange-400' // Clear
  if (weatherCode > 800) return 'from-gray-300 to-gray-500' // Clouds
  return 'from-blue-400 to-blue-600'
}

function WeatherWidget({ tripId }) {
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (tripId) {
      loadWeather()
    }
  }, [tripId])

  const loadWeather = async () => {
    try {
      setLoading(true)
      const response = await api.get(`/trip/${tripId}/weather`)
      setWeather(response.data)
    } catch (err) {
      setError('Failed to load weather data')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-32 mb-4" />
          <div className="h-24 bg-gray-100 rounded" />
        </div>
      </div>
    )
  }

  if (error || !weather) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <p className="text-gray-500 text-center">Weather data unavailable</p>
      </div>
    )
  }

  const current = weather.current
  const forecast = weather.forecast.list
  
  // Get one forecast per day (at noon)
  const dailyForecasts = []
  const processedDates = new Set()
  
  for (const item of forecast) {
    const date = new Date(item.dt * 1000).toDateString()
    const hour = new Date(item.dt * 1000).getHours()
    
    // Get forecast around noon for each day
    if (!processedDates.has(date) && hour >= 11 && hour <= 14) {
      dailyForecasts.push(item)
      processedDates.add(date)
    }
    
    if (dailyForecasts.length >= 5) break
  }

  return (
    <div className="weather-widget">
      {/* Current Weather */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`bg-gradient-to-br ${getBackgroundGradient(current.weather[0].id)} rounded-xl shadow-lg p-6 text-white mb-4`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold mb-1">Current Weather</h3>
            <p className="text-white/90">{current.name}</p>
          </div>
          {getWeatherIcon(current.weather[0].id, 'text-6xl')}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <div>
            <div className="text-5xl font-bold">
              {Math.round(current.main.temp)}°C
            </div>
            <div className="text-xl text-white/90 capitalize mt-1">
              {current.weather[0].description}
            </div>
          </div>

          <div className="space-y-2 text-right">
            <div className="flex items-center gap-2 justify-end">
              <FaThermometerHalf />
              <span>Feels like {Math.round(current.main.feels_like)}°C</span>
            </div>
            <div className="flex items-center gap-2 justify-end">
              <FaTint />
              <span>Humidity {current.main.humidity}%</span>
            </div>
            <div className="flex items-center gap-2 justify-end">
              <FaWind />
              <span>Wind {Math.round(current.wind.speed)} km/h</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 5-Day Forecast */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">5-Day Forecast</h3>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {dailyForecasts.map((day, index) => {
            const date = new Date(day.dt * 1000)
            const dayName = index === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' })
            
            return (
              <motion.div
                key={day.dt}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 text-center hover:shadow-md transition-shadow"
              >
                <p className="font-semibold text-gray-900 mb-2">{dayName}</p>
                <div className="flex justify-center mb-2">
                  {getWeatherIcon(day.weather[0].id, 'text-3xl')}
                </div>
                <div className="text-2xl font-bold text-gray-900 mb-1">
                  {Math.round(day.main.temp)}°
                </div>
                <p className="text-xs text-gray-600 capitalize">
                  {day.weather[0].description}
                </p>
                <div className="mt-2 pt-2 border-t border-gray-200 text-xs text-gray-600">
                  <div className="flex items-center justify-center gap-1">
                    <FaTint className="text-blue-500" />
                    {day.main.humidity}%
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Weather Tips */}
      <div className="mt-4 bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
        <h4 className="font-semibold text-blue-900 mb-2">💡 Weather Tips</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          {current.main.temp > 30 && (
            <li>• It's hot! Pack sunscreen and stay hydrated</li>
          )}
          {current.main.temp < 10 && (
            <li>• It's cold! Bring warm layers and a jacket</li>
          )}
          {current.weather[0].id >= 300 && current.weather[0].id < 600 && (
            <li>• Rain expected - don't forget an umbrella!</li>
          )}
          {current.main.humidity > 70 && (
            <li>• High humidity - pack moisture-wicking clothes</li>
          )}
          {current.wind.speed > 20 && (
            <li>• Windy conditions - secure loose items</li>
          )}
        </ul>
      </div>
    </div>
  )
}

export default WeatherWidget