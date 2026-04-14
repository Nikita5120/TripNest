import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FaLightbulb, FaPlus, FaSpinner, FaMapMarkerAlt } from 'react-icons/fa'
import api from '../../services/api'

const CATEGORY_COLORS = {
  sightseeing: 'bg-blue-100 text-blue-800 border-blue-300',
  food: 'bg-orange-100 text-orange-800 border-orange-300',
  activity: 'bg-green-100 text-green-800 border-green-300',
  transport: 'bg-purple-100 text-purple-800 border-purple-300',
  accommodation: 'bg-pink-100 text-pink-800 border-pink-300'
}

const CATEGORY_ICONS = {
  sightseeing: '🏛️',
  food: '🍽️',
  activity: '🎭',
  transport: '🚗',
  accommodation: '🏨'
}

// Predefined suggestions database
const SUGGESTIONS_DB = {
  paris: [
    { name: 'Eiffel Tower', category: 'sightseeing', description: 'Iconic iron tower with stunning city views', duration: 120, cost: 30, location: 'Champ de Mars, Paris' },
    { name: 'Louvre Museum', category: 'sightseeing', description: 'World\'s largest art museum', duration: 180, cost: 20, location: 'Rue de Rivoli, Paris' },
    { name: 'Notre-Dame Cathedral', category: 'sightseeing', description: 'Medieval Catholic cathedral', duration: 90, cost: 0, location: 'Île de la Cité, Paris' },
    { name: 'Seine River Cruise', category: 'activity', description: 'Scenic boat tour along the Seine', duration: 90, cost: 25, location: 'Port de la Bourdonnais, Paris' },
    { name: 'Le Café de Flore', category: 'food', description: 'Historic Parisian café', duration: 60, cost: 40, location: 'Saint-Germain-des-Prés, Paris' },
  ],
  tokyo: [
    { name: 'Tokyo Skytree', category: 'sightseeing', description: 'Tallest structure in Japan with observation decks', duration: 120, cost: 25, location: 'Sumida, Tokyo' },
    { name: 'Senso-ji Temple', category: 'sightseeing', description: 'Ancient Buddhist temple', duration: 90, cost: 0, location: 'Asakusa, Tokyo' },
    { name: 'Shibuya Crossing', category: 'sightseeing', description: 'World\'s busiest pedestrian crossing', duration: 30, cost: 0, location: 'Shibuya, Tokyo' },
    { name: 'Tsukiji Fish Market', category: 'food', description: 'Famous seafood market', duration: 120, cost: 30, location: 'Chuo, Tokyo' },
    { name: 'Meiji Shrine', category: 'sightseeing', description: 'Shinto shrine in forest setting', duration: 60, cost: 0, location: 'Shibuya, Tokyo' },
  ],
  newyork: [
    { name: 'Statue of Liberty', category: 'sightseeing', description: 'Iconic American symbol', duration: 180, cost: 24, location: 'Liberty Island, New York' },
    { name: 'Central Park', category: 'activity', description: 'Large urban park for walks and relaxation', duration: 120, cost: 0, location: 'Manhattan, New York' },
    { name: 'Times Square', category: 'sightseeing', description: 'Bright lights and Broadway shows', duration: 60, cost: 0, location: 'Manhattan, New York' },
    { name: 'Empire State Building', category: 'sightseeing', description: 'Iconic skyscraper with observation deck', duration: 90, cost: 44, location: '350 5th Ave, New York' },
    { name: 'Brooklyn Bridge', category: 'activity', description: 'Historic bridge with walking path', duration: 60, cost: 0, location: 'Brooklyn Bridge, New York' },
  ],
  london: [
    { name: 'Tower of London', category: 'sightseeing', description: 'Historic castle and Crown Jewels', duration: 150, cost: 35, location: 'Tower Hill, London' },
    { name: 'British Museum', category: 'sightseeing', description: 'World-renowned museum', duration: 180, cost: 0, location: 'Great Russell St, London' },
    { name: 'London Eye', category: 'activity', description: 'Giant observation wheel', duration: 60, cost: 30, location: 'South Bank, London' },
    { name: 'Big Ben', category: 'sightseeing', description: 'Iconic clock tower', duration: 30, cost: 0, location: 'Westminster, London' },
    { name: 'Covent Garden', category: 'food', description: 'Shopping and dining district', duration: 120, cost: 35, location: 'Covent Garden, London' },
  ],
  rome: [
    { name: 'Colosseum', category: 'sightseeing', description: 'Ancient Roman amphitheater', duration: 120, cost: 18, location: 'Piazza del Colosseo, Rome' },
    { name: 'Vatican Museums', category: 'sightseeing', description: 'Museums with Sistine Chapel', duration: 180, cost: 20, location: 'Vatican City, Rome' },
    { name: 'Trevi Fountain', category: 'sightseeing', description: 'Baroque fountain', duration: 30, cost: 0, location: 'Piazza di Trevi, Rome' },
    { name: 'Roman Forum', category: 'sightseeing', description: 'Ancient Roman ruins', duration: 90, cost: 16, location: 'Via della Salara Vecchia, Rome' },
    { name: 'Trastevere', category: 'food', description: 'Charming neighborhood with restaurants', duration: 120, cost: 40, location: 'Trastevere, Rome' },
  ],
  dubai: [
    { name: 'Burj Khalifa', category: 'sightseeing', description: 'World\'s tallest building', duration: 120, cost: 40, location: 'Downtown Dubai' },
    { name: 'Dubai Mall', category: 'activity', description: 'Massive shopping mall', duration: 180, cost: 0, location: 'Downtown Dubai' },
    { name: 'Desert Safari', category: 'activity', description: 'Dune bashing and camel rides', duration: 240, cost: 60, location: 'Dubai Desert' },
    { name: 'Palm Jumeirah', category: 'sightseeing', description: 'Artificial island', duration: 90, cost: 0, location: 'Palm Jumeirah, Dubai' },
    { name: 'Dubai Marina', category: 'activity', description: 'Waterfront dining and walks', duration: 120, cost: 30, location: 'Dubai Marina' },
  ]
}

function ActivitySuggestions({ destination, onAddActivity }) {
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)

  const generateSuggestions = async () => {
    setLoading(true)
    setShowSuggestions(true)

    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Normalize destination name
      const destKey = destination.toLowerCase().replace(/[^a-z]/g, '')
      
      // Get suggestions from database
      let foundSuggestions = SUGGESTIONS_DB[destKey] || []

      // If no match, provide generic suggestions
      if (foundSuggestions.length === 0) {
        foundSuggestions = [
          { name: `${destination} City Center`, category: 'sightseeing', description: 'Explore the heart of the city', duration: 120, cost: 0, location: `${destination} City Center` },
          { name: 'Local Market', category: 'food', description: 'Try authentic local cuisine', duration: 90, cost: 20, location: `${destination}` },
          { name: 'Historical Museum', category: 'sightseeing', description: 'Learn about local history', duration: 120, cost: 15, location: `${destination}` },
          { name: 'Popular Restaurant', category: 'food', description: 'Dine at a recommended spot', duration: 90, cost: 35, location: `${destination}` },
          { name: 'City Walking Tour', category: 'activity', description: 'Guided tour of main attractions', duration: 180, cost: 25, location: `${destination}` },
        ]
      }

      setSuggestions(foundSuggestions)
    } catch (error) {
      console.error('Failed to generate suggestions:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddSuggestion = (suggestion) => {
    onAddActivity({
      name: suggestion.name,
      description: suggestion.description,
      duration: suggestion.duration,
      cost: suggestion.cost,
      category: suggestion.category,
      locationName: suggestion.location
    })
  }

  return (
    <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-6 mb-6 border-2 border-blue-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <FaLightbulb className="text-3xl text-yellow-500" />
          <div>
            <h3 className="text-lg font-bold text-gray-900">AI Activity Suggestions</h3>
            <p className="text-sm text-gray-600">Get personalized recommendations for {destination}</p>
          </div>
        </div>
        <button
          onClick={generateSuggestions}
          disabled={loading}
          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
        >
          {loading ? (
            <>
              <FaSpinner className="animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <FaLightbulb />
              Get Suggestions
            </>
          )}
        </button>
      </div>

      <AnimatePresence>
        {showSuggestions && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 mt-4"
          >
            {loading ? (
              <div className="text-center py-8 text-gray-600">
                <FaSpinner className="animate-spin text-3xl mx-auto mb-2" />
                <p>Finding the best activities...</p>
              </div>
            ) : (
              <>
                {suggestions.map((suggestion, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`bg-white rounded-lg p-4 border-2 ${CATEGORY_COLORS[suggestion.category]} hover:shadow-lg transition-all`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-2xl">{CATEGORY_ICONS[suggestion.category]}</span>
                          <h4 className="font-semibold text-gray-900">{suggestion.name}</h4>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CATEGORY_COLORS[suggestion.category]}`}>
                            {suggestion.category}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{suggestion.description}</p>
                        <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                          <span>⏱️ {suggestion.duration} min</span>
                          <span>💰 ${suggestion.cost}</span>
                          <span className="flex items-center gap-1">
                            <FaMapMarkerAlt /> {suggestion.location}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleAddSuggestion(suggestion)}
                        className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 whitespace-nowrap transition-colors"
                      >
                        <FaPlus /> Add
                      </button>
                    </div>
                  </motion.div>
                ))}
                {suggestions.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <p>No suggestions found. Try generating again!</p>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default ActivitySuggestions