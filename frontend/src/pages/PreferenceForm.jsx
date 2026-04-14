import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FaMapMarkerAlt, FaCalendarAlt, FaDollarSign, FaSun, FaHotel, FaCar, FaHiking } from 'react-icons/fa'
import { toast } from 'react-toastify'
import api from '../services/api'

function PreferenceForm() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    destination: '',
    duration: '',
    actualBudget: '',
    season: 'spring',
    accommodation: 'hotel',
    transport: 'flight',
    activities: []
  })
  const [submitting, setSubmitting] = useState(false)

  const activityOptions = ['sightseeing', 'adventure', 'beach', 'mountain', 'cultural', 'nightlife', 'shopping', 'food']

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleActivityChange = (activity) => {
    setFormData(prev => ({
      ...prev,
      activities: prev.activities.includes(activity)
        ? prev.activities.filter(a => a !== activity)
        : [...prev.activities, activity]
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    
    try {
      // Convert to numbers to ensure correct types
      const tripData = {
        ...formData,
        duration: Number(formData.duration),
        actualBudget: Number(formData.actualBudget)
      }
      
      console.log('Submitting trip data:', tripData) // Debug log
      
      const response = await api.post('/trip', tripData)
      
      console.log('Trip created:', response.data) // Debug log
      
      toast.success('🎉 Trip created successfully!')
      navigate(`/budget?tripId=${response.data.trip._id}`)
    } catch (err) {
      console.error('Full error:', err) // Debug log
      console.error('Error response:', err.response?.data) // Debug log
      console.error('Error status:', err.response?.status) // Debug log
      
      const errorMessage = err.response?.data?.message || 'Failed to create trip. Please try again.'
      toast.error(`❌ ${errorMessage}`)
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-8">
      <motion.div
        className="max-w-2xl mx-auto px-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center space-x-2">
            <FaMapMarkerAlt className="text-primary-600" />
            <span>Trip Preferences</span>
          </h2>

          <motion.form
            onSubmit={handleSubmit}
            className="space-y-6"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.07 } },
            }}
          >
            <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                <FaMapMarkerAlt className="text-primary-600" />
                <span>Destination</span>
              </label>
              <input
                type="text"
                name="destination"
                required
                value={formData.destination}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="e.g., Paris, Tokyo"
              />
            </motion.div>

            <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                <FaCalendarAlt className="text-primary-600" />
                <span>Duration (days)</span>
              </label>
              <input
                type="number"
                name="duration"
                required
                min="1"
                value={formData.duration}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </motion.div>

            <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                <FaDollarSign className="text-primary-600" />
                <span>Budget ($)</span>
              </label>
              <input
                type="number"
                name="actualBudget"
                required
                min="0"
                value={formData.actualBudget}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </motion.div>

            <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                <FaSun className="text-secondary-500" />
                <span>Season</span>
              </label>
              <select
                name="season"
                value={formData.season}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="spring">Spring</option>
                <option value="summer">Summer</option>
                <option value="fall">Fall</option>
                <option value="winter">Winter</option>
              </select>
            </motion.div>

            <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                <FaHotel className="text-primary-600" />
                <span>Accommodation</span>
              </label>
              <select
                name="accommodation"
                value={formData.accommodation}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="hotel">Hotel</option>
                <option value="hostel">Hostel</option>
                <option value="airbnb">Airbnb</option>
                <option value="resort">Resort</option>
              </select>
            </motion.div>

            <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                <FaCar className="text-secondary-500" />
                <span>Transport</span>
              </label>
              <select
                name="transport"
                value={formData.transport}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="flight">Flight</option>
                <option value="train">Train</option>
                <option value="bus">Bus</option>
                <option value="car">Car</option>
              </select>
            </motion.div>

            <motion.div variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center space-x-2">
                <FaHiking className="text-primary-600" />
                <span>Activities</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {activityOptions.map(activity => (
                  <label key={activity} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.activities.includes(activity)}
                      onChange={() => handleActivityChange(activity)}
                      className="mr-2 accent-primary-600"
                    />
                    <span className="text-sm text-gray-700 capitalize">{activity}</span>
                  </label>
                ))}
              </div>
            </motion.div>

            <motion.div className="flex space-x-4" variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex-1 px-4 py-3 border border-gray-200 rounded-md text-gray-700 hover:bg-gray-50 hover:scale-105 active:scale-95 transition-transform duration-200"
              >
                Cancel
              </button>
              <motion.button
                type="submit"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                disabled={submitting}
                className="flex-1 px-4 py-3 bg-primary-600 text-white rounded-md hover:bg-primary-700 shadow-md disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {submitting ? 'Submitting...' : 'Get Budget Recommendation'}
              </motion.button>
            </motion.div>
          </motion.form>
        </div>
      </motion.div>
    </div>
  )
}

export default PreferenceForm

