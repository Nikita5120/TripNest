import express from 'express'
import Trip from '../models/Trip.js'
import { authenticate } from '../middleware/auth.js'
import axios from 'axios'

const router = express.Router()

// Test route (no auth) - Add at the TOP before authenticate middleware
router.get('/test/weather-key', (req, res) => {
  res.json({
    hasKey: !!process.env.OPENWEATHER_API_KEY,
    keyLength: process.env.OPENWEATHER_API_KEY?.length,
    firstChars: process.env.OPENWEATHER_API_KEY?.substring(0, 5)
  })
})

router.use(authenticate)

router.post('/', async (req, res) => {
  try {
    console.log('=== POST /api/trip ===')
    console.log('User ID:', req.user?._id)
    console.log('Body:', req.body)
    
    const tripData = {
      ...req.body,
      user: req.user._id
    }
    
    const trip = new Trip(tripData)
    await trip.save()
    
    console.log('✅ Trip created:', trip._id)
    res.status(201).json({ trip })
  } catch (error) {
    console.error('❌ POST trip ERROR:', error.message)
    console.error('Stack:', error.stack)
    res.status(500).json({ message: error.message })
  }
})

router.get('/', async (req, res) => {
  try {
    console.log('=== GET /api/trip ===')
    console.log('User ID:', req.user?._id)
    
    const trips = await Trip.find({ user: req.user._id }).sort({ createdAt: -1 })
    
    console.log('Found trips:', trips.length)
    res.json({ trips })
  } catch (error) {
    console.error('❌ GET trips ERROR:', error.message)
    console.error('Stack:', error.stack)
    res.status(500).json({ message: error.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }
    res.json({ trip })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Get weather forecast for trip destination - IMPROVED VERSION
router.get('/:id/weather', async (req, res) => {
  try {
    console.log('=== WEATHER REQUEST ===')
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    console.log('Destination:', trip.destination)

    const apiKey = process.env.OPENWEATHER_API_KEY
    console.log('API Key exists:', !!apiKey)
    console.log('API Key length:', apiKey?.length)
    
    if (!apiKey || apiKey === 'demo') {
      console.error('❌ Weather API key not configured')
      return res.status(500).json({ message: 'Weather API key not configured' })
    }

    // Get coordinates for destination
    const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(trip.destination)}&limit=1&appid=${apiKey}`
    console.log('Fetching geocoding...')
    
    const geoResponse = await axios.get(geoUrl)
    console.log('Geo response:', geoResponse.data)

    if (!geoResponse.data || geoResponse.data.length === 0) {
      console.error('❌ Location not found')
      return res.status(404).json({ message: 'Location not found' })
    }

    const { lat, lon } = geoResponse.data[0]
    console.log('Coordinates:', { lat, lon })

    // Get 5-day forecast
    console.log('Fetching forecast...')
    const forecastResponse = await axios.get(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`
    )

    // Get current weather
    console.log('Fetching current weather...')
    const currentResponse = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`
    )

    console.log('✅ Weather data fetched successfully')

    res.json({
      current: currentResponse.data,
      forecast: forecastResponse.data
    })
  } catch (error) {
    console.error('❌ Weather API error:', error.message)
    if (error.response) {
      console.error('API Error Response:', error.response.data)
      console.error('API Status:', error.response.status)
    }
    res.status(500).json({ 
      message: 'Failed to fetch weather data',
      error: error.message,
      details: error.response?.data
    })
  }
})

// Public shared trip endpoint (no auth required)
router.get('/shared/:id', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .select('-user')
      .lean()
    
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    res.json({ 
      trip: {
        ...trip,
        user: undefined
      }
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

const recalcItineraryTotals = (itinerary = { days: [] }) => {
  if (!itinerary?.days) return itinerary
  itinerary.days.forEach((day) => {
    const cost = day.activities?.reduce((sum, a) => sum + (a.cost || 0), 0) || 0
    const duration = day.activities?.reduce((sum, a) => sum + (a.duration || 0), 0) || 0
    day.totalCost = cost
    day.totalDuration = duration
    if (day.activities) {
      day.activities = day.activities
        .map((a, idx) => ({ ...a, order: a.order ?? idx }))
        .sort((a, b) => a.order - b.order)
    }
  })
  itinerary.totalCost = itinerary.days.reduce((sum, d) => sum + (d.totalCost || 0), 0)
  return itinerary
}

router.post('/:id/itinerary', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    const days = []
    const baseCost = trip.budget ? (trip.budget.total || 0) / (trip.duration || 1) : 0

    for (let i = 1; i <= (trip.duration || 1); i++) {
      days.push({
        dayNumber: i,
        date: undefined,
        activities: [],
        totalCost: Math.round(baseCost * (0.9 + Math.random() * 0.2)),
        totalDuration: 0
      })
    }

    const itinerary = recalcItineraryTotals({ days })
    trip.itinerary = itinerary
    await trip.save()

    res.json({ itinerary })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

router.put('/:id/itinerary', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    trip.itinerary = recalcItineraryTotals(req.body.itinerary || { days: [] })
    trip.markModified('itinerary')
    await trip.save()
    res.json({ success: true, itinerary: trip.itinerary })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

router.post('/:id/itinerary/activity', async (req, res) => {
  try {
    console.log('=== POST /api/trip/:id/itinerary/activity ===')
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    if (!trip.itinerary) trip.itinerary = { days: [] }
    const { dayNumber, activity } = req.body
    
    console.log('Adding activity to day:', dayNumber)
    console.log('Current days:', trip.itinerary.days.map(d => d.dayNumber))
    
    const dayIndex = trip.itinerary.days.findIndex((d) => d.dayNumber === dayNumber)
    
    if (dayIndex === -1) {
      console.log('Day not found, creating new day')
      trip.itinerary.days.push({
        dayNumber,
        date: undefined,
        activities: [{
          ...activity,
          id: `activity-${Date.now()}`,
          order: 0
        }],
        totalCost: 0,
        totalDuration: 0
      })
    } else {
      console.log('Day found at index:', dayIndex)
      trip.itinerary.days[dayIndex].activities.push({
        ...activity,
        id: `activity-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        order: trip.itinerary.days[dayIndex].activities.length
      })
    }

    trip.itinerary = recalcItineraryTotals(trip.itinerary)
    trip.markModified('itinerary')
    await trip.save()

    console.log('✅ Activity added successfully')
    res.json({ success: true, itinerary: trip.itinerary })
  } catch (error) {
    console.error('❌ Add activity error:', error)
    res.status(500).json({ message: error.message })
  }
})

router.put('/:id/itinerary/reorder', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    const { dayNumber, activities } = req.body
    const dayIndex = trip.itinerary?.days?.findIndex((d) => d.dayNumber === dayNumber)
    
    if (dayIndex === -1) {
      return res.status(404).json({ message: 'Day not found' })
    }

    trip.itinerary.days[dayIndex].activities = (activities || []).map((a, idx) => ({ ...a, order: a.order ?? idx }))
    trip.itinerary = recalcItineraryTotals(trip.itinerary)
    trip.markModified('itinerary')
    await trip.save()

    res.json({ success: true, itinerary: trip.itinerary })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

const getCategoryForItem = (name) => {
  const n = name.toLowerCase()
  if (['passport', 'wallet', 'insurance', 'ticket', 'confirmation', 'itinerary'].some(k => n.includes(k))) {
    return 'documents'
  }
  if (['t-shirt', 'pants', 'jeans', 'underwear', 'socks', 'jacket', 'sweater', 'shorts', 'swimsuit', 'hat', 'gloves', 'scarf'].some(k => n.includes(k))) {
    return 'clothing'
  }
  if (['toothbrush', 'toothpaste', 'shampoo', 'sunscreen', 'medication', 'medications'].some(k => n.includes(k))) {
    return 'toiletries'
  }
  if (['laptop', 'charger', 'phone'].some(k => n.includes(k))) {
    return 'electronics'
  }
  if (['hiking', 'boots', 'backpack', 'towel', 'flip flops', 'water bottle'].some(k => n.includes(k))) {
    return 'activities'
  }
  return 'essentials'
}

const getClothingSuggestions = (destination, season, duration) => {
  const safeDuration = Math.max(1, duration || 1)
  const items = [
    { name: 'T-shirts', quantity: Math.ceil(safeDuration / 2) },
    { name: 'Pants/Jeans', quantity: 2 },
    { name: 'Underwear', quantity: safeDuration },
    { name: 'Socks', quantity: safeDuration }
  ]
  
  if (season === 'winter') {
    items.push(
      { name: 'Winter jacket', essential: true },
      { name: 'Sweaters', quantity: 2 },
      { name: 'Gloves' },
      { name: 'Scarf' }
    )
  } else if (season === 'summer') {
    items.push(
      { name: 'Shorts', quantity: 2 },
      { name: 'Swimsuit' },
      { name: 'Sunglasses', essential: true },
      { name: 'Hat' }
    )
  }
  
  return items
}

const getActivityItems = (activities = []) => {
  const items = []
  const lower = activities.map(a => a.toLowerCase())
  if (lower.includes('hiking') || lower.includes('adventure')) {
    items.push(
      { name: 'Hiking boots', essential: true },
      { name: 'Backpack' },
      { name: 'Water bottle' }
    )
  }
  if (lower.includes('swimming') || lower.includes('beach')) {
    items.push(
      { name: 'Swimsuit', essential: true },
      { name: 'Beach towel' },
      { name: 'Flip flops' }
    )
  }
  return items
}

router.post('/:id/packing-list/generate', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    const packingList = {
      essentials: [
        { name: 'Passport', essential: true },
        { name: 'Phone', essential: true },
        { name: 'Charger', essential: true },
        { name: 'Wallet', essential: true },
        { name: 'Travel insurance documents', essential: true }
      ],
      clothing: getClothingSuggestions(trip.destination, trip.season, trip.duration),
      toiletries: [
        { name: 'Toothbrush' },
        { name: 'Toothpaste' },
        { name: 'Shampoo' },
        { name: 'Sunscreen' },
        { name: 'Medications' }
      ],
      activities: getActivityItems(trip.activities),
      documents: [
        { name: 'Flight tickets' },
        { name: 'Hotel confirmations' },
        { name: 'Travel itinerary' }
      ]
    }
    
    trip.packingList = {
      items: Object.values(packingList).flat().map(item => ({
        ...item,
        category: getCategoryForItem(item.name),
        packed: false
      })),
      lastUpdated: new Date()
    }
    
    await trip.save()
    res.json({ success: true, packingList: trip.packingList })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

router.put('/:id/packing-list/item/:itemId', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip || !trip.packingList) {
      return res.status(404).json({ message: 'Packing list not found' })
    }

    const item = trip.packingList.items.id?.(req.params.itemId)
    if (!item) {
      return res.status(404).json({ message: 'Item not found' })
    }

    Object.assign(item, req.body)
    trip.packingList.lastUpdated = new Date()
    await trip.save()

    res.json({ success: true, packingList: trip.packingList })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

router.post('/:id/packing-list/item', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    if (!trip.packingList) {
      trip.packingList = { items: [], lastUpdated: new Date() }
    }

    trip.packingList.items.push({
      name: req.body.name,
      category: req.body.category || 'other',
      packed: !!req.body.packed,
      essential: !!req.body.essential,
      quantity: req.body.quantity || 1
    })
    trip.packingList.lastUpdated = new Date()

    await trip.save()
    res.json({ success: true, packingList: trip.packingList })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

router.delete('/:id/packing-list/item/:itemId', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip || !trip.packingList) {
      return res.status(404).json({ message: 'Packing list not found' })
    }

    trip.packingList.items = trip.packingList.items.filter(
      (item) => item._id.toString() !== req.params.itemId
    )
    trip.packingList.lastUpdated = new Date()

    await trip.save()
    res.json({ success: true, packingList: trip.packingList })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

router.post('/:id/expense', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    if (!trip.expenses) {
      trip.expenses = []
    }

    trip.expenses.push(req.body)
    await trip.save()

    res.json({
      success: true,
      expense: trip.expenses[trip.expenses.length - 1],
      summary: trip.expenseSummary
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

router.get('/:id/expenses', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    res.json({
      success: true,
      expenses: trip.expenses || [],
      summary: trip.expenseSummary || {
        totalSpent: 0,
        byCategory: {
          accommodation: 0,
          food: 0,
          transport: 0,
          activities: 0,
          shopping: 0,
          other: 0
        }
      },
      budgetStatus: trip.getBudgetStatus()
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

router.put('/:id/expense/:expenseId', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    const expense = trip.expenses.id(req.params.expenseId)
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' })
    }

    Object.assign(expense, req.body)
    await trip.save()

    res.json({
      success: true,
      expense,
      summary: trip.expenseSummary
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

router.delete('/:id/expense/:expenseId', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    trip.expenses = trip.expenses.filter(
      (e) => e._id.toString() !== req.params.expenseId
    )
    await trip.save()

    res.json({
      success: true,
      summary: trip.expenseSummary
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

router.get('/:id/expense-analytics', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    const dailySpending = {}
    ;(trip.expenses || []).forEach(expense => {
      const date = new Date(expense.date).toISOString().split('T')[0]
      dailySpending[date] = (dailySpending[date] || 0) + expense.amount
    })

    const days = Object.keys(dailySpending).length || 1
    const totalSpent = trip.expenseSummary?.totalSpent || 0
    const avgDailySpend = totalSpent / days

    const remainingDays = Math.max(0, trip.duration - days)
    const projectedTotal = totalSpent + (avgDailySpend * remainingDays)

    res.json({
      success: true,
      analytics: {
        dailySpending,
        avgDailySpend,
        projectedTotal,
        budgetStatus: trip.getBudgetStatus()
      }
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

export default router