import { useState, useEffect } from 'react'
import axios from 'axios'
import { FaDollarSign, FaExchangeAlt } from 'react-icons/fa'
import { motion } from 'framer-motion'

function CurrencyConverter({ amount = 0 }) {
  const [rates, setRates] = useState({})
  const [selectedCurrency, setSelectedCurrency] = useState('EUR')
  const [convertedAmount, setConvertedAmount] = useState(0)

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const response = await axios.get('https://api.exchangerate-api.com/v4/latest/USD')
        setRates(response.data.rates || {})
      } catch (error) {
        console.error('Currency fetch error:', error)
      }
    }
    fetchRates()
  }, [])

  useEffect(() => {
    if (rates[selectedCurrency]) {
      setConvertedAmount((amount * rates[selectedCurrency]).toFixed(2))
    }
  }, [amount, selectedCurrency, rates])

  const popularCurrencies = ['EUR', 'GBP', 'JPY', 'INR', 'AUD', 'CAD', 'CHF']

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/90 p-6 rounded-lg shadow-lg border border-gray-100"
    >
      <div className="flex items-center gap-2 mb-4">
        <FaExchangeAlt className="text-primary-600 text-xl" />
        <h3 className="text-lg font-semibold">Currency Converter</h3>
      </div>
      
      <div className="space-y-4">
        <div>
          <p className="text-sm text-gray-600 mb-1">Your Budget (USD)</p>
          <div className="flex items-center gap-2 text-2xl font-bold text-gray-800">
            <FaDollarSign className="text-primary-600" />
            {amount?.toLocaleString?.() || amount}
          </div>
        </div>

        <div>
          <label className="block text-sm text-gray-600 mb-2">Convert to:</label>
          <select
            value={selectedCurrency}
            onChange={(e) => setSelectedCurrency(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            {popularCurrencies.map(currency => (
              <option key={currency} value={currency}>{currency}</option>
            ))}
          </select>
        </div>

        <div className="bg-gradient-to-r from-primary-50 to-secondary-50 p-4 rounded-lg">
          <p className="text-sm text-gray-600 mb-1">Converted Amount</p>
          <p className="text-3xl font-bold text-primary-700">
            {convertedAmount} {selectedCurrency}
          </p>
        </div>
      </div>
    </motion.div>
  )
}

export default CurrencyConverter

