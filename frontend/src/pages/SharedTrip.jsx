import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { FaPlane, FaCalendar, FaDollarSign, FaMapMarkerAlt, FaClock } from 'react-icons/fa'
import { motion } from 'framer-motion'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'

function SharedTrip() {
  const { id } = useParams()
  const [trip, setTrip] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadTrip()
  }, [id])

  const loadTrip = async () => {
    try {
      setLoading(true)
      // Use public endpoint (we'll create this in backend)
      const response = await api.get(`/trip/${id}`)
      setTrip(response.data.trip)
    } catch (err) {
      setError('Trip not found or is private')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <LoadingSpinner />

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Trip Not Found</h2>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    )
  }

  if (!trip) return null

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl overflow-hidden"
        >
          {/* Hero Section */}
          <div className="bg-gradient-to-r from-primary-600 to-secondary-600 p-8 text-white">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
                  <FaPlane className="text-3xl" />
                  {trip.destination}
                </h1>
                <div className="flex flex-wrap gap-4 text-primary-100">
                  <span className="flex items-center gap-2">
                    <FaCalendar /> {trip.duration} days
                  </span>
                  <span className="flex items-center gap-2">
                    <FaDollarSign /> ${trip.budget?.total || trip.actualBudget}
                  </span>
                  <span className="capitalize">{trip.season}</span>
                </div>
              </div>
              <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                <p className="text-sm">Shared by</p>
                <p className="font-semibold">Anonymous</p>
              </div>
            </div>
          </div>

          {/* Trip Details */}
          <div className="p-8">
            {/* Itinerary */}
            {trip.itinerary?.days && trip.itinerary.days.length > 0 && (
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4 text-gray-900">Itinerary</h2>
                <div className="space-y-4">
                  {trip.itinerary.days.map((day) => (
                    <div
                      key={day.dayNumber}
                      className="bg-gray-50 rounded-lg p-6 border border-gray-200"
                    >
                      <h3 className="text-xl font-semibold mb-4 text-gray-900">
                        Day {day.dayNumber}
                      </h3>
                      {day.activities && day.activities.length > 0 ? (
                        <div className="space-y-3">
                          {day.activities.map((activity, idx) => (
                            <div
                              key={idx}
                              className="bg-white p-4 rounded-lg border border-gray-200"
                            >
                              <h4 className="font-semibold text-gray-900 mb-2">
                                {activity.name}
                              </h4>
                              {activity.description && (
                                <p className="text-sm text-gray-600 mb-2">
                                  {activity.description}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                                {activity.startTime && (
                                  <span className="flex items-center gap-1">
                                    <FaClock /> {activity.startTime}
                                    {activity.endTime && ` - ${activity.endTime}`}
                                  </span>
                                )}
                                {activity.location?.name && (
                                  <span className="flex items-center gap-1">
                                    <FaMapMarkerAlt /> {activity.location.name}
                                  </span>
                                )}
                                {activity.cost > 0 && (
                                  <span className="flex items-center gap-1">
                                    <FaDollarSign /> ${activity.cost}
                                  </span>
                                )}
                                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs">
                                  {activity.category}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-500">No activities planned for this day</p>
                      )}
                      <div className="mt-4 flex gap-4 text-sm font-medium text-gray-700">
                        <span>Duration: {day.totalDuration || 0} min</span>
                        <span>Cost: ${day.totalCost || 0}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Packing List */}
            {trip.packingList?.items && trip.packingList.items.length > 0 && (
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4 text-gray-900">Packing List</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {trip.packingList.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-gray-50 p-3 rounded-lg border border-gray-200 flex items-center gap-2"
                    >
                      <span className="text-gray-700">
                        {item.name}
                        {item.quantity > 1 && ` (×${item.quantity})`}
                      </span>
                      {item.essential && (
                        <span className="px-2 py-0.5 bg-red-100 text-red-600 text-xs rounded-full">
                          Essential
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Budget Summary */}
            {trip.budget && (
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4 text-gray-900">Budget</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(trip.budget).map(([key, value]) => (
                    key !== 'total' && (
                      <div key={key} className="bg-gray-50 p-4 rounded-lg text-center">
                        <p className="text-sm text-gray-600 capitalize mb-1">{key}</p>
                        <p className="text-xl font-bold text-primary-600">${value}</p>
                      </div>
                    )
                  ))}
                </div>
              </section>
            )}

            {/* Call to Action */}
            <div className="mt-8 p-6 bg-gradient-to-r from-primary-600 to-secondary-600 rounded-xl text-white text-center">
              <h3 className="text-2xl font-bold mb-2">Create Your Own Trip!</h3>
              <p className="mb-4 text-primary-100">
                Plan your perfect trip with AI-powered recommendations
              </p>
              <button
                onClick={() => window.location.href = '/register'}
                className="px-6 py-3 bg-white text-primary-600 rounded-lg font-semibold hover:bg-primary-50 transition-colors"
              >
                Get Started Free
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default SharedTrip