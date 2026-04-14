import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FaPlane, FaCalendar, FaDollarSign, FaMapMarkedAlt, FaPlus } from 'react-icons/fa'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts'
import LoadingSpinner from '../components/LoadingSpinner'

function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [trips, setTrips] = useState([])
  const [budgetData, setBudgetData] = useState([])
  const [categoryData, setCategoryData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTrips()
  }, [])

  const fetchTrips = async () => {
    try {
      setLoading(true)
      const response = await api.get('/trip')
      setTrips(response.data.trips)

      const budgetChart = response.data.trips.map(trip => ({
        name: trip.destination,
        predicted: trip.budget?.total || 0,
        actual: trip.actualBudget || 0
      }))
      setBudgetData(budgetChart)

      const categories = response.data.trips.reduce((acc, trip) => {
        if (trip.budget) {
          acc.travel += trip.budget.travel || 0
          acc.stay += trip.budget.stay || 0
          acc.food += trip.budget.food || 0
          acc.activities += trip.budget.activities || 0
        }
        return acc
      }, { travel: 0, stay: 0, food: 0, activities: 0 })

      const categoryChart = Object.entries(categories).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value
      }))
      setCategoryData(categoryChart)
    } catch (error) {
      console.error('Failed to fetch trips:', error)
    } finally {
      setLoading(false)
    }
  }

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042']

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  }

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  }

  if (loading) {
    return <LoadingSpinner />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50">
      <nav className="bg-gradient-to-r from-primary-600 to-secondary-500 shadow text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-2">
              <FaMapMarkedAlt className="text-2xl" />
              <h1 className="text-xl font-bold">Tour Planner</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-white/90">{user?.name}</span>
              <button
                onClick={() => navigate('/preferences')}
                className="inline-flex items-center px-4 py-2 bg-white text-primary-700 font-semibold rounded-md shadow hover:scale-105 active:scale-95 transition-transform duration-200 hover:shadow-lg"
              >
                <FaPlus className="mr-2" /> New Trip
              </button>
              <button
                onClick={logout}
                className="px-4 py-2 bg-white/20 text-white rounded-md hover:bg-white/30 hover:scale-105 active:scale-95 transition-transform duration-200"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <motion.div
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-sm uppercase tracking-wide text-primary-700 font-semibold">Welcome back</p>
            <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
          </div>
          <FaPlane className="text-4xl text-primary-600" />
        </div>

        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={cardVariants} className="bg-white p-6 rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300">
            <h3 className="text-lg font-semibold mb-4 text-gray-900">Budget vs Predicted</h3>
            <div className="overflow-x-auto">
              <BarChart width={500} height={280} data={budgetData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="predicted" fill="#14b8a6" />
                <Bar dataKey="actual" fill="#f97316" />
              </BarChart>
            </div>
          </motion.div>

          <motion.div variants={cardVariants} className="bg-white p-6 rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300">
            <h3 className="text-lg font-semibold mb-4 text-gray-900">Category Breakdown</h3>
            <div className="flex justify-center">
              <PieChart width={480} height={280}>
                <Pie
                  data={categoryData}
                  cx={240}
                  cy={140}
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={90}
                  fill="#14b8a6"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </div>
          </motion.div>
        </motion.div>

        <motion.div className="bg-white rounded-xl shadow-lg">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Recent Trips</h3>
            <FaPlane className="text-primary-500" />
          </div>
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {trips.map((trip) => (
              <motion.div
                key={trip._id}
                variants={cardVariants}
                whileHover={{ scale: 1.02 }}
                className="rounded-lg border border-gray-100 p-4 bg-gradient-to-br from-white to-primary-50 hover:shadow-xl transition-shadow duration-300"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <FaPlane className="text-primary-600" />
                    <p className="text-lg font-semibold text-gray-900">{trip.destination}</p>
                  </div>
                  <span className="text-sm text-gray-500 flex items-center"><FaCalendar className="mr-1" /> {trip.duration} days</span>
                </div>
                <div className="flex items-center text-primary-700 font-semibold mb-3">
                  <FaDollarSign className="mr-1" /> {trip.budget?.total || 0}
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600 flex items-center space-x-2">
                    <FaMapMarkedAlt className="text-secondary-500" />
                    <span>{trip.startDate ? trip.startDate : 'Upcoming trip'}</span>
                  </div>
                  <button
                    onClick={() => navigate(`/itinerary/${trip._id}`)}
                    className="px-3 py-1 bg-primary-500 text-white rounded-md hover:bg-primary-600 hover:scale-105 active:scale-95 transition-transform duration-200"
                  >
                    View
                  </button>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  )
}

export default Dashboard