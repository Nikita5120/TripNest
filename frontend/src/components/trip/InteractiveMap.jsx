import { useEffect, useState, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { FaMapMarkerAlt, FaClock, FaDollarSign } from 'react-icons/fa'

// Fix for default marker icons
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

// Custom marker colors
const createCustomIcon = (color, number) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 32px;
        height: 32px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid white;
        box-shadow: 0 2px 5px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <span style="
          transform: rotate(45deg);
          color: white;
          font-weight: bold;
          font-size: 14px;
        ">${number}</span>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  })
}

const CATEGORY_COLORS = {
  sightseeing: '#3b82f6',
  food: '#f97316',
  activity: '#10b981',
  transport: '#8b5cf6',
  accommodation: '#ec4899'
}

// Component to fit map bounds
function MapBounds({ positions }) {
  const map = useMap()

  useEffect(() => {
    if (positions.length > 0) {
      const bounds = L.latLngBounds(positions)
      map.fitBounds(bounds, { padding: [50, 50] })
    }
  }, [positions, map])

  return null
}

// Geocoding function using Nominatim (OpenStreetMap)
async function geocodeLocation(locationName) {
  if (!locationName) return null
  
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationName)}&limit=1`
    )
    const data = await response.json()
    
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      }
    }
    return null
  } catch (error) {
    console.error('Geocoding error:', error)
    return null
  }
}

function InteractiveMap({ itinerary, selectedDay = null }) {
  const [markers, setMarkers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadMarkers()
  }, [itinerary, selectedDay])

  const loadMarkers = async () => {
    setLoading(true)
    const allMarkers = []

    const daysToShow = selectedDay 
      ? itinerary.days.filter(d => d.dayNumber === selectedDay)
      : itinerary.days

    for (const day of daysToShow) {
      if (!day.activities) continue

      for (let i = 0; i < day.activities.length; i++) {
        const activity = day.activities[i]
        
        if (!activity.location?.name) continue

        // Check if we already have coordinates
        let coords = activity.location.coordinates
        
        // If not, geocode the location
        if (!coords || !coords.lat || !coords.lng) {
          coords = await geocodeLocation(activity.location.name)
          
          // Add small delay to respect rate limits
          await new Promise(resolve => setTimeout(resolve, 1000))
        }

        if (coords) {
          allMarkers.push({
            ...activity,
            dayNumber: day.dayNumber,
            position: coords,
            number: i + 1
          })
        }
      }
    }

    setMarkers(allMarkers)
    setLoading(false)
  }

  const positions = useMemo(() => 
    markers.map(m => [m.position.lat, m.position.lng]),
    [markers]
  )

  const center = useMemo(() => {
    if (positions.length === 0) return [51.505, -0.09] // Default to London
    const avgLat = positions.reduce((sum, p) => sum + p[0], 0) / positions.length
    const avgLng = positions.reduce((sum, p) => sum + p[1], 0) / positions.length
    return [avgLat, avgLng]
  }, [positions])

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 h-[500px] flex items-center justify-center">
        <div className="text-gray-600">Loading map...</div>
      </div>
    )
  }

  if (markers.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 h-[500px] flex items-center justify-center">
        <div className="text-center text-gray-500">
          <FaMapMarkerAlt className="text-4xl mx-auto mb-2" />
          <p>No locations to display</p>
          <p className="text-sm">Add location names to your activities to see them on the map</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <FaMapMarkerAlt className="text-primary-600" />
          Interactive Map
          {selectedDay && <span className="text-sm text-gray-600">- Day {selectedDay}</span>}
        </h3>
        <p className="text-sm text-gray-600 mt-1">
          {markers.length} location{markers.length !== 1 ? 's' : ''} • Click markers for details
        </p>
      </div>

      <div className="h-[500px] rounded-lg overflow-hidden border-2 border-gray-200">
        <MapContainer
          center={center}
          zoom={13}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapBounds positions={positions} />

          {/* Markers */}
          {markers.map((marker, idx) => (
            <Marker
              key={idx}
              position={[marker.position.lat, marker.position.lng]}
              icon={createCustomIcon(
                CATEGORY_COLORS[marker.category] || '#6b7280',
                marker.number
              )}
            >
              <Popup>
                <div className="p-2 min-w-[200px]">
                  <h4 className="font-semibold text-gray-900 mb-2">{marker.name}</h4>
                  
                  {marker.description && (
                    <p className="text-sm text-gray-600 mb-2">{marker.description}</p>
                  )}
                  
                  <div className="space-y-1 text-sm">
                    <div className="flex items-center gap-2 text-gray-700">
                      <span className="font-medium">Day {marker.dayNumber}</span>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-xs">
                        {marker.category}
                      </span>
                    </div>
                    
                    {marker.startTime && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <FaClock className="text-xs" />
                        <span>{marker.startTime}</span>
                      </div>
                    )}
                    
                    {marker.cost > 0 && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <FaDollarSign className="text-xs" />
                        <span>${marker.cost}</span>
                      </div>
                    )}
                    
                    {marker.location?.name && (
                      <div className="text-gray-500 text-xs mt-2">
                        📍 {marker.location.name}
                      </div>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Route lines */}
          {positions.length > 1 && (
            <Polyline
              positions={positions}
              color="#3b82f6"
              weight={3}
              opacity={0.6}
              dashArray="10, 10"
            />
          )}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-3">
        {Object.entries(CATEGORY_COLORS).map(([category, color]) => (
          <div key={category} className="flex items-center gap-2">
            <div
              className="w-4 h-4 rounded-full border-2 border-white"
              style={{ backgroundColor: color, boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }}
            />
            <span className="text-sm text-gray-600 capitalize">{category}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default InteractiveMap