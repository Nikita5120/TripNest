import { useState, useEffect } from 'react'
import axios from 'axios'
import { motion } from 'framer-motion'

function DestinationGallery({ destination }) {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY
        const response = await axios.get(
          `https://api.unsplash.com/search/photos?query=${destination} travel&per_page=6&client_id=${UNSPLASH_ACCESS_KEY}`
        )
        setImages(response.data.results)
        setLoading(false)
      } catch (error) {
        console.error('Image fetch error:', error)
        setLoading(false)
      }
    }

    if (destination) {
      fetchImages()
    }
  }, [destination])

  if (loading) {
    return (
      <div className="space-y-4">
        <h3 className="text-xl font-semibold text-gray-800 dark:text-white">
          Explore {destination}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-gray-200 dark:bg-gray-700 rounded-lg h-48 animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  if (!images.length) {
    return null
  }

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-semibold text-gray-800 dark:text-white">
        Explore {destination}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {images.map((image, index) => (
          <motion.div
            key={image.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            className="relative overflow-hidden rounded-lg shadow-lg group cursor-pointer"
          >
            <img
              src={image.urls.small}
              alt={image.alt_description || destination}
              className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div className="absolute bottom-4 left-4 text-white">
                <p className="text-sm font-medium">
                  Photo by {image.user.name}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export default DestinationGallery


