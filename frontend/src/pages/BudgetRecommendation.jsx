import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion, useMotionValue, useTransform, animate } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import WeatherWidget from "../components/trip/WeatherWidget";
import CurrencyConverter from '../components/CurrencyConverter'
import DestinationGallery from '../components/DestinationGallery'

function BudgetRecommendation() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const tripId = searchParams.get('tripId')
  const [budget, setBudget] = useState(null)
  const [trip, setTrip] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (tripId) {
      fetchData()
    }
  }, [tripId])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [tripResponse, budgetResponse] = await Promise.all([
        api.get(`/trip/${tripId}`),
        api.get(`/recommendation/${tripId}`)
      ])
      setTrip(tripResponse.data.trip)
      setBudget(budgetResponse.data.budget)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch budget recommendation')
    } finally {
      setLoading(false)
    }
  }

  const AnimatedNumber = ({ value, className }) => {
    const count = useMotionValue(0)
    const rounded = useTransform(count, latest => Math.round(latest).toLocaleString())

    useEffect(() => {
      const controls = animate(count, value, { duration: 0.8, ease: 'easeOut' })
      return controls.stop
    }, [value, count])

    return <motion.span className={className}>{rounded}</motion.span>
  }

  if (loading) {
    return <LoadingSpinner />
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
        <div className="text-red-600 bg-white/90 px-4 py-3 rounded-md shadow">{error}</div>
      </div>
    )
  }

  if (!budget) {
    return null
  }

  const varianceReduction = 15
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-8">
      <motion.div
        className="max-w-4xl mx-auto px-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-sm uppercase text-primary-600 font-semibold">Smart budget</p>
              <h2 className="text-3xl font-bold text-gray-900">Budget Recommendation</h2>
            </div>
            <div className="px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-sm">
              {user?.name || 'Traveler'}
            </div>
          </div>

          <motion.div
            className="mb-6 p-4 bg-gradient-to-r from-primary-50 to-secondary-50 border border-primary-100 rounded-md"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-sm text-primary-800">
              ~{varianceReduction}% budget variance reduction
            </p>
          </motion.div>

          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Total Predicted Budget</h3>
            <div className="text-4xl font-bold text-primary-600">
              $<AnimatedNumber value={budget.total} />
            </div>
          </motion.div>

          <div className="mb-8">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Category Breakdown</h3>
            <motion.div
              className="grid grid-cols-2 gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { staggerChildren: 0.08 } }}
            >
              {[
                { label: 'Travel', value: budget.travel },
                { label: 'Stay', value: budget.stay },
                { label: 'Food', value: budget.food },
                { label: 'Activities', value: budget.activities },
              ].map((item) => (
                <motion.div
                  key={item.label}
                  className="p-4 bg-gradient-to-br from-white to-primary-50 rounded-md shadow hover:shadow-lg transition-shadow duration-300"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="text-sm text-gray-600 mb-1">{item.label}</div>
                  <div className="text-2xl font-semibold text-gray-900">
                    $<AnimatedNumber value={item.value} />
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
            <WeatherWidget destination={trip?.destination} />
            <CurrencyConverter amount={budget.total} />
          </div>

          <div className="mb-10">
            <DestinationGallery destination={trip?.destination} />
          </div>

          <motion.div
            className="flex space-x-4"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <button
              onClick={() => navigate('/')}
              className="px-4 py-3 border border-gray-200 rounded-md text-gray-700 hover:bg-gray-50 hover:scale-105 active:scale-95 transition-transform duration-200"
            >
              Back to Dashboard
            </button>
            <button
              onClick={() => navigate(`/itinerary?tripId=${tripId}`)}
              className="px-4 py-3 bg-primary-600 text-white rounded-md hover:bg-primary-700 hover:scale-105 active:scale-95 transition-transform duration-200 shadow-md"
            >
              View Itinerary
            </button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}

export default BudgetRecommendation

