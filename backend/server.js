import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/auth.js'
import tripRoutes from './routes/trip.js'
import recommendationRoutes from './routes/recommendation.js'
import packingExpenseRoutes from './routes/packingExpense.js'


dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// Proper CORS configuration for production
const allowedOrigins = process.env.FRONTEND_URL 
  ? [process.env.FRONTEND_URL, 'http://localhost:5173'] 
  : ['http://localhost:5173']

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}))
app.use(express.json())

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tourplanner')

mongoose.connection.on('connected', () => {
  console.log('MongoDB connected')
})

mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err)
})

app.use('/api/auth', authRoutes)
app.use('/api/trip', tripRoutes)
app.use('/api/recommendation', recommendationRoutes)
app.use('/api/trip', packingExpenseRoutes)

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})

