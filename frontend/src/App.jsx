import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import PreferenceForm from './pages/PreferenceForm'
import BudgetRecommendation from './pages/BudgetRecommendation'
import Itinerary from './pages/Itinerary'
import SharedTrip from './pages/SharedTrip'

function PrivateRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" />
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/preferences" element={<PrivateRoute><PreferenceForm /></PrivateRoute>} />
          <Route path="/budget" element={<PrivateRoute><BudgetRecommendation /></PrivateRoute>} />
          <Route path="/itinerary/:id" element={<PrivateRoute><Itinerary /></PrivateRoute>} />
          <Route path="/shared-trip/:id" element={<SharedTrip />} />
        </Routes>
        <ToastContainer 
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
        />
      </Router>
    </AuthProvider>
  )
}

export default App