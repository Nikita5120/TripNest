import { motion } from 'framer-motion'

function LoadingSpinner() {
  return (
    <div className="flex justify-center items-center h-screen">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full"
      />
    </div>
  )
}

export default LoadingSpinner

