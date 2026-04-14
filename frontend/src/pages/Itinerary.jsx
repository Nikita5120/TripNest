import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { FaShare, FaDollarSign } from 'react-icons/fa'
import { useAuth } from '../contexts/AuthContext'
import { toast } from 'react-toastify'
import api from '../services/api'
import PackingList from '../components/trip/PackingList'
import ExpenseTracker from '../components/trip/ExpenseTracker'
import ItineraryBuilder from '../components/trip/ItineraryBuilder'

function Itinerary() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { id: tripId } = useParams()
  const [trip, setTrip] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('itinerary')

  useEffect(() => {
    if (tripId) {
      fetchTrip()
    }
  }, [tripId])

  const fetchTrip = async () => {
    try {
      setLoading(true)
      const response = await api.get(`/trip/${tripId}`)
      setTrip(response.data.trip)
      
      // Initialize itinerary if it doesn't exist
      if (!response.data.trip.itinerary) {
        await api.post(`/trip/${tripId}/itinerary`)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch trip')
    } finally {
      setLoading(false)
    }
  }

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/shared-trip/${tripId}`

    // Copy to clipboard
    navigator.clipboard.writeText(shareUrl).then(() => {
      toast.success('Share link copied to clipboard!')
    }).catch(() => {
      toast.error('Failed to copy link')
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-red-600">{error}</div>
      </div>
    )
  }

  if (!trip) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-8">
          {/* Header with Share Button */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-3xl font-bold text-gray-900">{trip.destination}</h2>
              <p className="text-gray-600 mt-1">
                {trip.duration} days • ${trip.budget?.total || trip.actualBudget}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleShare}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
              >
                <FaShare /> Share Trip
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 border border-gray-200 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Back to Dashboard
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mb-6 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('itinerary')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'itinerary'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              📅 Itinerary
            </button>
            <button
              onClick={() => setActiveTab('packing')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'packing'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              🎒 Packing List
            </button>
            <button
              onClick={() => setActiveTab('expenses')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'expenses'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              💰 Expenses
            </button>
          </div>

          {/* Tab Content */}
          <div className="mt-6">
            {activeTab === 'itinerary' && <ItineraryBuilder tripId={tripId} />}
            {activeTab === 'packing' && <PackingList tripId={tripId} />}
            {activeTab === 'expenses' && <ExpenseTracker tripId={tripId} />}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Itinerary