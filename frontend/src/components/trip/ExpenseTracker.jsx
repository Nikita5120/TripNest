import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip,
  LineChart, Line, XAxis, YAxis, CartesianGrid
} from 'recharts'
import { FaPlus, FaEdit, FaTrash, FaReceipt, FaDollarSign } from 'react-icons/fa'
import api from '../../services/api'

const COLORS = {
  accommodation: '#3b82f6',
  food: '#f97316',
  transport: '#8b5cf6',
  activities: '#10b981',
  shopping: '#ec4899',
  other: '#6b7280'
}

const CATEGORY_ICONS = {
  accommodation: '🏨',
  food: '🍽️',
  transport: '🚗',
  activities: '🎭',
  shopping: '🛍️',
  other: '💰'
}

function ExpenseTracker({ tripId }) {
  const [expenses, setExpenses] = useState([])
  const [summary, setSummary] = useState(null)
  const [budgetStatus, setBudgetStatus] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [loading, setLoading] = useState(true)
  const [newExpense, setNewExpense] = useState({
    category: 'food',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  })

  useEffect(() => {
    if (tripId) {
      loadExpenses()
      loadAnalytics()
    }
  }, [tripId])

  const loadExpenses = async () => {
    try {
      setLoading(true)
      const response = await api.get(`/trip/${tripId}/expenses`)
      setExpenses(response.data.expenses || [])
      setSummary(response.data.summary)
      setBudgetStatus(response.data.budgetStatus)
    } catch (error) {
      console.error('Failed to load expenses:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadAnalytics = async () => {
    try {
      const response = await api.get(`/trip/${tripId}/expense-analytics`)
      setAnalytics(response.data.analytics)
    } catch (error) {
      console.error('Failed to load analytics:', error)
    }
  }

  const addExpense = async () => {
    if (!newExpense.amount || parseFloat(newExpense.amount) <= 0) {
      return
    }

    try {
      await api.post(`/trip/${tripId}/expense`, {
        ...newExpense,
        amount: parseFloat(newExpense.amount)
      })
      
      // Clear form
      setNewExpense({
        category: 'food',
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0]
      })
      setShowAddModal(false)
      
      // Reload all data from backend
      await loadExpenses()  // This will refresh summary and budgetStatus
      await loadAnalytics()  // This will refresh charts
    } catch (error) {
      console.error('Failed to add expense:', error)
    }
  }

  const deleteExpense = async (expenseId) => {
    try {
      await api.delete(`/trip/${tripId}/expense/${expenseId}`)
      
      // Reload all data from backend
      await loadExpenses()  // This will refresh everything
      await loadAnalytics()  // This will refresh charts
    } catch (error) {
      console.error('Failed to delete expense:', error)
    }
  }

  const pieData = summary ? Object.entries(summary.byCategory)
    .filter(([_, value]) => value > 0)
    .map(([name, value]) => ({ name, value }))
    : []

  const lineData = analytics ? Object.entries(analytics.dailySpending)
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    : []

  const getStatusColor = (status) => {
    switch (status) {
      case 'good': return 'text-green-600 bg-green-100'
      case 'warning': return 'text-yellow-600 bg-yellow-100'
      case 'over': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="text-gray-600">Loading expenses...</div>
      </div>
    )
  }

  return (
    <div className="expense-tracker mt-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2 text-gray-900">
          <FaDollarSign className="text-green-600" />
          Expense Tracker
        </h2>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 hover:scale-105 active:scale-95 transition-transform duration-200 flex items-center gap-2"
        >
          <FaPlus /> Add Expense
        </button>
      </div>

      {/* Budget Status */}
      {budgetStatus && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-lg shadow-sm"
          >
            <p className="text-sm text-gray-600 mb-1">Total Budget</p>
            <p className="text-2xl font-bold text-gray-900">
              ${budgetStatus.totalBudget.toFixed(2)}
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-6 rounded-lg shadow-sm"
          >
            <p className="text-sm text-gray-600 mb-1">Spent</p>
            <p className="text-2xl font-bold text-blue-600">
              ${budgetStatus.totalSpent.toFixed(2)}
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white p-6 rounded-lg shadow-sm"
          >
            <p className="text-sm text-gray-600 mb-1">Remaining</p>
            <p className={`text-2xl font-bold ${
              budgetStatus.remaining >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              ${Math.abs(budgetStatus.remaining).toFixed(2)}
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white p-6 rounded-lg shadow-sm"
          >
            <p className="text-sm text-gray-600 mb-1">Status</p>
            <p className={`text-lg font-semibold px-3 py-1 rounded-full inline-block ${
              getStatusColor(budgetStatus.status)
            }`}>
              {budgetStatus.percentageUsed.toFixed(0)}% used
            </p>
          </motion.div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Pie Chart */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-6 rounded-lg shadow-sm"
        >
          <h3 className="text-lg font-semibold mb-4 text-gray-900">Spending by Category</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name}: ${(percent * 100).toFixed(0)}%`
                  }
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-500">
              No expenses yet
            </div>
          )}
        </motion.div>

        {/* Line Chart */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-6 rounded-lg shadow-sm"
        >
          <h3 className="text-lg font-semibold mb-4 text-gray-900">Daily Spending</h3>
          {lineData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={lineData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                />
                <YAxis />
                <Tooltip
                  formatter={(value) => `$${value.toFixed(2)}`}
                  labelFormatter={(date) => new Date(date).toLocaleDateString()}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6', r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-500">
              No spending data yet
            </div>
          )}
        </motion.div>
      </div>

      {/* Expense List */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4 text-gray-900">Recent Expenses</h3>
        <div className="space-y-3">
          {expenses.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No expenses yet. Add your first expense!
            </p>
          ) : (
            expenses.slice().reverse().map(expense => (
              <motion.div
                key={expense._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="text-3xl">
                  {CATEGORY_ICONS[expense.category]}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">
                    {expense.description || expense.category}
                  </p>
                  <p className="text-sm text-gray-600">
                    {new Date(expense.date).toLocaleDateString()} • {expense.category}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold" style={{ color: COLORS[expense.category] }}>
                    ${expense.amount.toFixed(2)}
                  </p>
                </div>
                <button
                  onClick={() => deleteExpense(expense._id)}
                  className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                  aria-label="Delete expense"
                >
                  <FaTrash />
                </button>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl"
          >
            <h3 className="text-xl font-bold mb-4 text-gray-900">Add Expense</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">Category</label>
                <select
                  value={newExpense.category}
                  onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  {Object.keys(COLORS).map(cat => (
                    <option key={cat} value={cat}>
                      {CATEGORY_ICONS[cat]} {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newExpense.amount}
                  onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">Description</label>
                <input
                  type="text"
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="What did you buy?"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">Date</label>
                <input
                  type="date"
                  value={newExpense.date}
                  onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={addExpense}
                disabled={!newExpense.amount || parseFloat(newExpense.amount) <= 0}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                Add Expense
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default ExpenseTracker