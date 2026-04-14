import express from 'express'
import Trip from '../models/Trip.js'
import { authenticate } from '../middleware/auth.js'
import axios from 'axios'

const router = express.Router()

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001'

router.use(authenticate)

router.get('/:tripId', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.tripId, user: req.user._id })
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' })
    }

    if (trip.budget) {
      return res.json({ budget: trip.budget })
    }

    try {
      const mlResponse = await axios.post(`${ML_SERVICE_URL}/predict-budget`, {
        destination: trip.destination,
        duration: trip.duration,
        season: trip.season,
        accommodation: trip.accommodation,
        transport: trip.transport,
        activities: trip.activities,
        budget: trip.budget || 0
      })

      const budget = mlResponse.data.budget
      trip.budget = budget
      await trip.save()

      res.json({ budget })
    } catch (mlError) {
      console.error('ML service error:', mlError.message)
      
      const fallbackBudget = calculateFallbackBudget(trip)
      trip.budget = fallbackBudget
      await trip.save()

      res.json({ budget: fallbackBudget })
    }
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

function calculateFallbackBudget(trip) {
  const baseBudget = 2000
  const duration = trip.duration || 7
  
  const accommodationMultipliers = {
    hotel: 1.5,
    resort: 2.0,
    airbnb: 1.2,
    hostel: 0.8
  }
  
  const transportMultipliers = {
    flight: 1.5,
    train: 1.0,
    bus: 0.7,
    car: 0.9
  }
  
  const seasonMultipliers = {
    spring: 1.0,
    summer: 1.3,
    fall: 1.1,
    winter: 0.9
  }
  
  const multiplier = (accommodationMultipliers[trip.accommodation] || 1.0) *
                     (transportMultipliers[trip.transport] || 1.0) *
                     (seasonMultipliers[trip.season] || 1.0)
  
  const total = Math.round(baseBudget * multiplier * (duration / 7))
  const travel = Math.round(total * 0.3)
  const stay = Math.round(total * 0.4)
  const food = Math.round(total * 0.2)
  const activities = Math.round(total * 0.1)
  
  return { total, travel, stay, food, activities }
}

export default router

