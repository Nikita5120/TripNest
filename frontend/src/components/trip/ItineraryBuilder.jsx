import { useEffect, useMemo, useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { format } from 'date-fns'
import { FaGripVertical, FaClock, FaMapMarkerAlt, FaDollarSign, FaEdit, FaTrash, FaPlus } from 'react-icons/fa'
import api from '../../services/api'
import InteractiveMap from './InteractiveMap'
import ActivitySuggestions from './ActivitySuggestions'
import WeatherWidget from './WeatherWidget'

const categoryColors = {
  sightseeing: 'bg-blue-100 text-blue-800',
  food: 'bg-orange-100 text-orange-800',
  activity: 'bg-green-100 text-green-800',
  transport: 'bg-purple-100 text-purple-800',
  accommodation: 'bg-pink-100 text-pink-800'
}

const categoryOptions = Object.keys(categoryColors)

const normalizeItinerary = (itinerary) => {
  const days = (itinerary?.days || []).map((d, idx) => ({
    ...d,
    dayNumber: d.dayNumber ?? d.day ?? idx + 1,
    activities: (d.activities || []).map((a, aIdx) => ({
      ...a,
      id: a.id || a._id?.toString?.() || `activity-${idx}-${aIdx}-${Date.now()}`,
      order: a.order ?? aIdx
    })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  })).sort((a, b) => a.dayNumber - b.dayNumber)

  return { ...itinerary, days }
}

const recalcItinerary = (itinerary) => {
  const days = (itinerary?.days || []).map((day) => {
    const activities = (day.activities || []).map((a, idx) => ({ ...a, order: a.order ?? idx }))
    const totalCost = activities.reduce((sum, a) => sum + (a.cost || 0), 0)
    const totalDuration = activities.reduce((sum, a) => sum + (a.duration || 0), 0)
    return { ...day, activities, totalCost, totalDuration }
  })
  const totalCost = days.reduce((sum, d) => sum + (d.totalCost || 0), 0)
  return { ...itinerary, days, totalCost }
}

function ActivityCard({ activity, onEdit, onDelete }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: activity.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-white border-2 border-gray-200 rounded-lg p-4 mb-3 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start gap-3">
        <button
          className="cursor-grab active:cursor-grabbing mt-1"
          {...attributes}
          {...listeners}
        >
          <FaGripVertical className="text-gray-400" />
        </button>
        
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold text-gray-900">{activity.name}</h4>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${categoryColors[activity.category] || 'bg-gray-100 text-gray-800'}`}>
              {activity.category || 'uncategorized'}
            </span>
          </div>
          
          {activity.description && (
            <p className="text-sm text-gray-600 mb-2">{activity.description}</p>
          )}
          
          <div className="flex flex-wrap gap-3 text-sm text-gray-600">
            {activity.startTime && (
              <span className="flex items-center gap-1">
                <FaClock /> {activity.startTime}
                {activity.endTime && ` - ${activity.endTime}`}
              </span>
            )}
            {activity.location?.name && (
              <span className="flex items-center gap-1">
                <FaMapMarkerAlt /> {activity.location.name}
              </span>
            )}
            {activity.cost != null && activity.cost !== '' && (
              <span className="flex items-center gap-1">
                <FaDollarSign /> ${Number(activity.cost).toFixed(2)}
              </span>
            )}
          </div>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => onEdit(activity)}
            className="p-2 text-blue-600 hover:bg-blue-50 rounded"
            aria-label="Edit activity"
          >
            <FaEdit />
          </button>
          <button
            onClick={() => onDelete(activity.id)}
            className="p-2 text-red-600 hover:bg-red-50 rounded"
            aria-label="Delete activity"
          >
            <FaTrash />
          </button>
        </div>
      </div>
    </div>
  )
}

function DaySection({ day, onAddActivity, onReorder, onEditActivity, onDeleteActivity }) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = (event) => {
    const { active, over } = event
    if (!over) return
    if (active.id !== over.id) {
      const oldIndex = day.activities.findIndex(a => a.id === active.id)
      const newIndex = day.activities.findIndex(a => a.id === over.id)
      const newActivities = arrayMove(day.activities, oldIndex, newIndex)
      onReorder(day.dayNumber, newActivities)
    }
  }

  const dateLabel = useMemo(() => {
    if (!day.date) return null
    try {
      return format(new Date(day.date), 'EEEE, MMMM d, yyyy')
    } catch (e) {
      return null
    }
  }, [day.date])

  return (
    <div className="bg-gray-50 rounded-lg p-6 mb-6 border border-gray-100">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-xl font-bold">Day {day.dayNumber}</h3>
          {dateLabel && (
            <p className="text-sm text-gray-600">
              {dateLabel}
            </p>
          )}
        </div>
        <button
          onClick={() => onAddActivity(day.dayNumber)}
          className="px-3 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 hover:scale-105 active:scale-95 transition-transform duration-200"
        >
          + Add Activity
        </button>
      </div>

      {day.activities.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No activities planned yet. Add your first activity!
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={day.activities.map(a => a.id)}
            strategy={verticalListSortingStrategy}
          >
            {day.activities.map(activity => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                onEdit={onEditActivity}
                onDelete={onDeleteActivity}
              />
            ))}
          </SortableContext>
        </DndContext>
      )}

      <div className="mt-4 flex gap-4 text-sm text-gray-700">
        <span className="font-medium">
          Total Duration: {day.totalDuration || 0} min
        </span>
        <span className="font-medium">
          Total Cost: ${Number(day.totalCost || 0).toFixed(2)}
        </span>
      </div>
    </div>
  )
}

function ItineraryBuilder({ tripId }) {
  const [itinerary, setItinerary] = useState({ days: [] })
  const [loading, setLoading] = useState(true)
  const [tripDestination, setTripDestination] = useState('')
  const [showActivityModal, setShowActivityModal] = useState(false)
  const [selectedDay, setSelectedDay] = useState(null)
  const [editingActivity, setEditingActivity] = useState(null)
  const [form, setForm] = useState({
    name: '',
    description: '',
    startTime: '',
    endTime: '',
    duration: '',
    locationName: '',
    cost: '',
    category: 'sightseeing',
    notes: ''
  })

  useEffect(() => {
    if (tripId) {
      loadItinerary()
    }
  }, [tripId])

  const loadItinerary = async () => {
    try {
      setLoading(true)
      const response = await api.get(`/trip/${tripId}`)
      const normalized = recalcItinerary(normalizeItinerary(response.data.trip.itinerary || { days: [] }))
      setItinerary(normalized)
      setTripDestination(response.data.trip.destination || '')
    } catch (error) {
      console.error('Failed to load itinerary:', error)
    } finally {
      setLoading(false)
    }
  }

  const saveItinerary = async (updatedItinerary) => {
    try {
      const response = await api.put(`/trip/${tripId}/itinerary`, { itinerary: updatedItinerary })
      const normalized = recalcItinerary(normalizeItinerary(response.data.itinerary))
      setItinerary(normalized)
    } catch (error) {
      console.error('Failed to save itinerary:', error)
    }
  }

  const handleAddActivity = async () => {
    if (!form.name || !selectedDay) return
    const payload = {
      dayNumber: selectedDay,
      activity: {
        name: form.name,
        description: form.description,
        startTime: form.startTime,
        endTime: form.endTime,
        duration: form.duration ? Number(form.duration) : undefined,
        cost: form.cost ? Number(form.cost) : undefined,
        category: form.category,
        notes: form.notes,
        location: form.locationName ? { name: form.locationName } : undefined
      }
    }
    try {
      const response = await api.post(`/trip/${tripId}/itinerary/activity`, payload)
      const normalized = recalcItinerary(normalizeItinerary(response.data.itinerary))
      setItinerary(normalized)
      closeModal()
    } catch (error) {
      console.error('Failed to add activity:', error)
    }
  }

  const handleUpdateActivity = async () => {
    if (!editingActivity || !selectedDay) return
    const updatedItinerary = recalcItinerary({
      ...itinerary,
      days: itinerary.days.map((day) => {
        if (day.dayNumber !== selectedDay) return day
        return {
          ...day,
          activities: day.activities.map((a) =>
            a.id === editingActivity.id
              ? {
                  ...a,
                  name: form.name,
                  description: form.description,
                  startTime: form.startTime,
                  endTime: form.endTime,
                  duration: form.duration ? Number(form.duration) : undefined,
                  cost: form.cost ? Number(form.cost) : undefined,
                  category: form.category,
                  notes: form.notes,
                  location: form.locationName ? { name: form.locationName } : undefined
                }
              : a
          )
        }
      })
    })
    await saveItinerary(updatedItinerary)
    closeModal()
  }

  const handleDeleteActivity = async (activityId) => {
    const updatedItinerary = recalcItinerary({
      ...itinerary,
      days: itinerary.days.map((day) => ({
        ...day,
        activities: day.activities.filter((a) => a.id !== activityId)
      }))
    })
    await saveItinerary(updatedItinerary)
  }

  const handleReorder = async (dayNumber, newActivities) => {
    const updatedItinerary = recalcItinerary({
      ...itinerary,
      days: itinerary.days.map((d) =>
        d.dayNumber === dayNumber ? { ...d, activities: newActivities } : d
      )
    })
    setItinerary(updatedItinerary)
    try {
      const response = await api.put(`/trip/${tripId}/itinerary/reorder`, {
        dayNumber,
        activities: newActivities
      })
      const normalized = recalcItinerary(normalizeItinerary(response.data.itinerary))
      setItinerary(normalized)
    } catch (error) {
      console.error('Failed to reorder activities:', error)
    }
  }

  const openModalForDay = (dayNumber) => {
    setSelectedDay(dayNumber)
    setEditingActivity(null)
    setForm({
      name: '',
      description: '',
      startTime: '',
      endTime: '',
      duration: '',
      locationName: '',
      cost: '',
      category: 'sightseeing',
      notes: ''
    })
    setShowActivityModal(true)
  }

  const openModalForEdit = (activity, dayNumber) => {
    setSelectedDay(dayNumber)
    setEditingActivity(activity)
    setForm({
      name: activity.name || '',
      description: activity.description || '',
      startTime: activity.startTime || '',
      endTime: activity.endTime || '',
      duration: activity.duration || '',
      locationName: activity.location?.name || '',
      cost: activity.cost ?? '',
      category: activity.category || 'sightseeing',
      notes: activity.notes || ''
    })
    setShowActivityModal(true)
  }

  const closeModal = () => {
    setShowActivityModal(false)
    setEditingActivity(null)
    setSelectedDay(null)
  }

  if (loading) {
    return (
      <div className="mt-8 bg-white rounded-xl p-6 shadow-sm">
        <div className="h-5 w-40 bg-gray-200 rounded mb-4 animate-pulse" />
        <div className="h-32 bg-gray-100 rounded animate-pulse" />
      </div>
    )
  }

  return (
    <div className="itinerary-builder mt-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-gray-900">Itinerary Builder</h2>
        <button
          onClick={() => openModalForDay((itinerary.days[0]?.dayNumber) || 1)}
          className="px-4 py-2 bg-secondary-500 text-white rounded-md hover:bg-secondary-600 hover:scale-105 active:scale-95 transition-transform duration-200 flex items-center gap-2"
        >
          <FaPlus /> Quick Add
        </button>
      </div>
      
      <p className="text-gray-600 mb-6">Drag and drop activities to reorder your day.</p>
      
      {/* Weather Widget */}
      {tripId && (
        <div className="mb-6">
          <WeatherWidget tripId={tripId} />
        </div>
      )}

      {/* Activity Suggestions */}
      {tripDestination && itinerary.days.length > 0 && (
        <ActivitySuggestions
          destination={tripDestination}
          onAddActivity={(activityData) => {
            setForm({
              name: activityData.name,
              description: activityData.description,
              startTime: '',
              endTime: '',
              duration: activityData.duration?.toString() || '',
              locationName: activityData.locationName || '',
              cost: activityData.cost?.toString() || '',
              category: activityData.category,
              notes: ''
            })
            setSelectedDay(itinerary.days[0]?.dayNumber || 1)
            setShowActivityModal(true)
          }}
        />
      )}

      {/* Days */}
      {itinerary.days.length === 0 ? (
        <div className="bg-white rounded-xl p-6 shadow-sm text-center text-gray-500">
          No itinerary yet. Generate one from the dashboard or add activities to start planning.
        </div>
      ) : (
        <>
          {itinerary.days.map((day, index) => (
            <DaySection
              key={`day-${day.dayNumber || index}`}
              day={day}
              onAddActivity={(dayNum) => openModalForDay(dayNum)}
              onReorder={handleReorder}
              onEditActivity={(activity) => openModalForEdit(activity, day.dayNumber)}
              onDeleteActivity={handleDeleteActivity}
            />
          ))}

          {/* Interactive Map */}
          {itinerary.days.some(d => d.activities?.length > 0) && (
            <div className="mt-8">
              <InteractiveMap itinerary={itinerary} />
            </div>
          )}
        </>
      )}

      {/* Add/Edit Activity Modal */}
      {showActivityModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 relative max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4 text-gray-900">
              {editingActivity ? 'Edit Activity' : 'Add Activity'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Activity name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={2}
                  placeholder="Optional details"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="e.g. 90"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cost ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.cost}
                    onChange={(e) => setForm({ ...form, cost: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="e.g. 25.00"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location name</label>
                <input
                  type="text"
                  value={form.locationName}
                  onChange={(e) => setForm({ ...form, locationName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="E.g. Eiffel Tower, Paris"
                />
                <p className="text-xs text-gray-500 mt-1">💡 Add location to see it on the map</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={2}
                  placeholder="Optional notes"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={closeModal}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={editingActivity ? handleUpdateActivity : handleAddActivity}
                disabled={!form.name}
                className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {editingActivity ? 'Update Activity' : 'Add Activity'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ItineraryBuilder