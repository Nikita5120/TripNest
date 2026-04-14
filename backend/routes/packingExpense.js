import express from 'express'
import Trip from '../models/Trip.js'

const router = express.Router()

// ========== PACKING LIST ROUTES ==========

// Generate packing list
router.post('/:id/packing-list/generate', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
    
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    const packingList = {
      essentials: [
        { name: 'Passport', essential: true, category: 'essentials' },
        { name: 'Phone', essential: true, category: 'essentials' },
        { name: 'Charger', essential: true, category: 'essentials' },
        { name: 'Wallet', essential: true, category: 'essentials' }
      ],
      clothing: getClothingSuggestions(trip.destination, trip.season, trip.duration),
      toiletries: [
        { name: 'Toothbrush', category: 'toiletries' },
        { name: 'Toothpaste', category: 'toiletries' },
        { name: 'Shampoo', category: 'toiletries' },
        { name: 'Sunscreen', category: 'toiletries', essential: true }
      ],
      activities: getActivityItems(trip.activities),
      documents: [
        { name: 'Flight tickets', category: 'documents', essential: true },
        { name: 'Hotel confirmations', category: 'documents' }
      ]
    }
    
    trip.packingList = {
      items: Object.values(packingList).flat(),
      lastUpdated: new Date()
    }
    
    await trip.save()
    res.json({ success: true, packingList: trip.packingList })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Update packing item
router.put('/:id/packing-list/item/:itemId', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
    const item = trip.packingList.items.id(req.params.itemId)
    
    Object.assign(item, req.body)
    trip.packingList.lastUpdated = new Date()
    
    await trip.save()
    res.json({ success: true, packingList: trip.packingList })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Add packing item
router.post('/:id/packing-list/item', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
    
    trip.packingList.items.push(req.body)
    trip.packingList.lastUpdated = new Date()
    
    await trip.save()
    res.json({ success: true, packingList: trip.packingList })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Delete packing item
router.delete('/:id/packing-list/item/:itemId', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
    
    trip.packingList.items = trip.packingList.items.filter(
      item => item._id.toString() !== req.params.itemId
    )
    trip.packingList.lastUpdated = new Date()
    
    await trip.save()
    res.json({ success: true, packingList: trip.packingList })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// ========== EXPENSE TRACKING ROUTES ==========

// Add expense
router.post('/:id/expense', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
    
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

// Get expenses
router.get('/:id/expenses', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
    
    res.json({ 
      success: true, 
      expenses: trip.expenses,
      summary: trip.expenseSummary
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Update expense
router.put('/:id/expense/:expenseId', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
    const expense = trip.expenses.id(req.params.expenseId)
    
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

// Delete expense
router.delete('/:id/expense/:expenseId', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
    
    trip.expenses = trip.expenses.filter(
      e => e._id.toString() !== req.params.expenseId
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

// Helper functions
function getClothingSuggestions(destination, season, duration) {
  const items = [
    { name: 'T-shirts', quantity: Math.ceil(duration / 2), category: 'clothing' },
    { name: 'Pants', quantity: 2, category: 'clothing' },
    { name: 'Underwear', quantity: duration, category: 'clothing' },
    { name: 'Socks', quantity: duration, category: 'clothing' }
  ]
  
  if (season === 'winter') {
    items.push(
      { name: 'Winter jacket', essential: true, category: 'clothing' },
      { name: 'Sweater', quantity: 2, category: 'clothing' }
    )
  } else if (season === 'summer') {
    items.push(
      { name: 'Shorts', quantity: 2, category: 'clothing' },
      { name: 'Swimsuit', category: 'clothing' },
      { name: 'Sunglasses', essential: true, category: 'clothing' }
    )
  }
  
  return items
}

function getActivityItems(activities) {
  const items = []
  if (activities && activities.includes('hiking')) {
    items.push(
      { name: 'Hiking boots', essential: true, category: 'activities' },
      { name: 'Backpack', category: 'activities' }
    )
  }
  if (activities && (activities.includes('swimming') || activities.includes('beach'))) {
    items.push(
      { name: 'Swimsuit', essential: true, category: 'activities' },
      { name: 'Beach towel', category: 'activities' }
    )
  }
  return items
}

export default router