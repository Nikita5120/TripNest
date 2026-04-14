import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FaCheck, FaPlus, FaTrash, FaPrint, FaDownload,
  FaSuitcase, FaTshirt, FaToilet, FaHiking, FaPassport, FaLaptop
} from 'react-icons/fa'
import api from '../../services/api'

const categoryIcons = {
  essentials: FaPassport,
  clothing: FaTshirt,
  toiletries: FaToilet,
  activities: FaHiking,
  documents: FaPassport,
  electronics: FaLaptop,
  other: FaSuitcase
}

const categoryColors = {
  essentials: 'red',
  clothing: 'blue',
  toiletries: 'green',
  activities: 'purple',
  documents: 'yellow',
  electronics: 'indigo',
  other: 'gray'
}

function PackingList({ tripId }) {
  const [packingList, setPackingList] = useState({ items: [] })
  const [loading, setLoading] = useState(true)
  const [newItem, setNewItem] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('other')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (tripId) {
      loadPackingList()
    }
  }, [tripId])

  const loadPackingList = async () => {
    try {
      setLoading(true)
      const response = await api.get(`/trip/${tripId}`)
      setPackingList(response.data.trip.packingList || { items: [] })
    } catch (error) {
      console.error('Failed to load packing list:', error)
    } finally {
      setLoading(false)
    }
  }

  const generateList = async () => {
    try {
      setLoading(true)
      const response = await api.post(`/trip/${tripId}/packing-list/generate`)
      setPackingList(response.data.packingList)
    } catch (error) {
      console.error('Failed to generate list:', error)
    } finally {
      setLoading(false)
    }
  }

  const togglePacked = async (itemId) => {
    const item = packingList.items.find((i) => i._id === itemId)
    if (!item) return
    try {
      const response = await api.put(
        `/trip/${tripId}/packing-list/item/${itemId}`,
        { packed: !item.packed }
      )
      setPackingList(response.data.packingList)
    } catch (error) {
      console.error('Failed to update item:', error)
    }
  }

  const addItem = async () => {
    if (!newItem.trim()) return
    
    try {
      const response = await api.post(`/trip/${tripId}/packing-list/item`, {
        name: newItem,
        category: selectedCategory,
        packed: false
      })
      setPackingList(response.data.packingList)
      setNewItem('')
    } catch (error) {
      console.error('Failed to add item:', error)
    }
  }

  const deleteItem = async (itemId) => {
    try {
      const response = await api.delete(
        `/trip/${tripId}/packing-list/item/${itemId}`
      )
      setPackingList(response.data.packingList)
    } catch (error) {
      console.error('Failed to delete item:', error)
    }
  }

  const progress = packingList.items.length > 0
    ? (packingList.items.filter((i) => i.packed).length / packingList.items.length) * 100
    : 0

  const filteredItems = filter === 'all'
    ? packingList.items
    : packingList.items.filter((i) => i.category === filter)

  const groupedItems = filteredItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = []
    acc[item.category].push(item)
    return acc
  }, {})

  if (loading) {
    return (
      <div className="mt-8">
        <div className="h-4 w-40 bg-gray-200 rounded mb-4 animate-pulse" />
        <div className="h-24 bg-gray-100 rounded-lg animate-pulse" />
      </div>
    )
  }

  return (
    <div className="mt-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <FaSuitcase className="text-primary-600" />
          Packing List
        </h2>
        <div className="flex gap-2">
          <button
            onClick={generateList}
            className="px-4 py-2 rounded-md bg-secondary-500 text-white hover:bg-secondary-600 hover:scale-105 active:scale-95 transition-transform duration-200"
          >
            Generate Smart List
          </button>
          <button
            type="button"
            className="px-3 py-2 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
          >
            <FaPrint />
          </button>
          <button
            type="button"
            className="px-3 py-2 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
          >
            <FaDownload />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between mb-2">
          <span className="text-sm font-medium">Packing Progress</span>
          <span className="text-sm font-medium">{Math.round(progress)}%</span>
        </div>
        <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
            className="h-full bg-gradient-to-r from-primary-500 to-secondary-500"
          />
        </div>
        {progress === 100 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="mt-4 p-4 bg-green-100 text-green-800 rounded-lg text-center"
          >
            🎉 All packed! You're ready to go!
          </motion.div>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-full text-sm ${
            filter === 'all' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          All ({packingList.items.length})
        </button>
        {Object.keys(groupedItems).map((category) => (
          <button
            key={category}
            onClick={() => setFilter(category)}
            className={`px-4 py-2 rounded-full text-sm capitalize ${
              filter === category
                ? `bg-${categoryColors[category]}-600 text-white`
                : 'bg-gray-200 text-gray-700'
            }`}
          >
            {category} ({groupedItems[category].length})
          </button>
        ))}
      </div>

      {/* Add Item */}
      <div className="flex flex-col md:flex-row gap-2 mb-6">
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-4 py-2 border border-gray-200 rounded-lg"
        >
          {Object.keys(categoryIcons).map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addItem()}
          placeholder="Add item..."
          className="flex-1 px-4 py-2 border border-gray-200 rounded-lg"
        />
        <button
          onClick={addItem}
          className="px-4 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 hover:scale-105 active:scale-95 transition-transform duration-200 flex items-center justify-center"
        >
          <FaPlus />
        </button>
      </div>

      {/* Items List */}
      <div className="space-y-6">
        <AnimatePresence>
          {Object.entries(groupedItems).map(([category, items]) => {
            const Icon = categoryIcons[category]
            return (
              <motion.div
                key={category}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-white/90 rounded-lg shadow-sm p-4"
              >
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 capitalize">
                  <Icon className={`text-${categoryColors[category]}-600`} />
                  {category}
                </h3>
                <div className="space-y-2">
                  {items.map((item) => (
                    <motion.div
                      key={item._id}
                      layout
                      className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                        item.packed
                          ? 'bg-green-50 border-green-200'
                          : item.essential
                          ? 'bg-red-50 border-red-200'
                          : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <button
                        onClick={() => togglePacked(item._id)}
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                          item.packed
                            ? 'bg-green-500 border-green-500'
                            : 'border-gray-300 hover:border-green-500'
                        }`}
                      >
                        {item.packed && <FaCheck className="text-white text-xs" />}
                      </button>
                      <span className={`flex-1 text-sm ${item.packed ? 'line-through text-gray-500' : 'text-gray-800'}`}>
                        {item.name}
                        {item.quantity > 1 && ` (×${item.quantity})`}
                      </span>
                      {item.essential && (
                        <span className="px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full">
                          Essential
                        </span>
                      )}
                      <button
                        onClick={() => deleteItem(item._id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <FaTrash />
                      </button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default PackingList


