import mongoose from 'mongoose'

const budgetSchema = new mongoose.Schema({
  total: Number,
  travel: Number,
  stay: Number,
  food: Number,
  activities: Number
}, { _id: false })

const activitySchema = new mongoose.Schema({
  id: String,
  name: { type: String, required: true },
  description: String,
  startTime: String,
  endTime: String,
  duration: Number,
  location: {
    name: String,
    address: String,
    coordinates: { lat: Number, lng: Number }
  },
  cost: Number,
  category: {
    type: String,
    enum: ['sightseeing', 'food', 'activity', 'transport', 'accommodation']
  },
  notes: String,
  order: Number
}, { _id: false })

const itineraryDaySchema = new mongoose.Schema({
  dayNumber: Number,
  date: Date,
  activities: [activitySchema],
  totalCost: Number,
  totalDuration: Number
}, { _id: false })

const itinerarySchema = new mongoose.Schema({
  days: [itineraryDaySchema],
  totalCost: Number
}, { _id: false })

const packingItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: {
    type: String,
    enum: ['essentials', 'clothing', 'toiletries', 'activities', 'documents', 'electronics', 'other']
  },
  packed: { type: Boolean, default: false },
  essential: { type: Boolean, default: false },
  quantity: { type: Number, default: 1 }
}, { _id: true })

const packingListSchema = new mongoose.Schema({
  items: [packingItemSchema],
  lastUpdated: Date
}, { _id: false })

const expenseSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['accommodation', 'food', 'transport', 'activities', 'shopping', 'other'],
    required: true
  },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'USD' },
  description: String,
  date: { type: Date, default: Date.now },
  receipt: String,
  location: String,
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'digital'],
    default: 'card'
  },
  createdAt: { type: Date, default: Date.now }
}, { _id: true })

const expenseSummarySchema = new mongoose.Schema({
  totalSpent: { type: Number, default: 0 },
  byCategory: {
    accommodation: { type: Number, default: 0 },
    food: { type: Number, default: 0 },
    transport: { type: Number, default: 0 },
    activities: { type: Number, default: 0 },
    shopping: { type: Number, default: 0 },
    other: { type: Number, default: 0 }
  },
  lastUpdated: Date
}, { _id: false })

const tripSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  destination: {
    type: String,
    required: true
  },
  duration: {
    type: Number,
    required: true
  },
  budget: budgetSchema,
  actualBudget: Number,
  season: {
    type: String,
    enum: ['spring', 'summer', 'fall', 'winter']
  },
  accommodation: {
    type: String,
    enum: ['hotel', 'hostel', 'airbnb', 'resort']
  },
  transport: {
    type: String,
    enum: ['flight', 'train', 'bus', 'car']
  },
  activities: [String],
  itinerary: itinerarySchema,
  packingList: packingListSchema,
  expenses: [expenseSchema],
  expenseSummary: expenseSummarySchema
}, {
  timestamps: true
})

// Method to calculate expense summary
tripSchema.methods.calculateExpenseSummary = function() {
  const summary = {
    totalSpent: 0,
    byCategory: {
      accommodation: 0,
      food: 0,
      transport: 0,
      activities: 0,
      shopping: 0,
      other: 0
    }
  }

  this.expenses.forEach(expense => {
    summary.totalSpent += expense.amount
    if (summary.byCategory[expense.category] !== undefined) {
      summary.byCategory[expense.category] += expense.amount
    }
  })

  this.expenseSummary = {
    ...summary,
    lastUpdated: new Date()
  }
}

// Method to get budget status
tripSchema.methods.getBudgetStatus = function() {
  const totalBudget = this.budget?.total || this.actualBudget || 0
  const totalSpent = this.expenseSummary?.totalSpent || 0
  const remaining = totalBudget - totalSpent
  const percentageUsed = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0

  return {
    totalBudget,
    totalSpent,
    remaining,
    percentageUsed,
    status: percentageUsed >= 100 ? 'over' : percentageUsed >= 80 ? 'warning' : 'good'
  }
}

// Auto-calculate expense summary on save
tripSchema.pre('save', function(next) {
  if (this.isModified('expenses')) {
    this.calculateExpenseSummary()
  }
  next()
})

export default mongoose.model('Trip', tripSchema)