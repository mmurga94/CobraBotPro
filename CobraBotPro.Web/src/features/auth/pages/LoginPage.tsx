import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { DollarSign } from 'lucide-react'
import { LoginForm } from '../components/LoginForm'
import { SignUpForm } from '../components/SignUpForm'
import { useAuthState } from '../hooks/useAuthState'

export const LoginPage = () => {
  const { isAuthenticated } = useAuthState()
  const location = useLocation()
  const isSignupRoute = location.pathname === '/signup'
  const [isSignUp, setIsSignUp] = useState(isSignupRoute)

  // Get the intended destination from location state, default to dashboard
  const from = location.state?.from?.pathname || '/dashboard'

  // If already authenticated, redirect to intended destination
  if (isAuthenticated) {
    return <Navigate to={from} replace />
  }

  const handleAuthSuccess = () => {
    // Navigation will be handled by the AuthGuard/authentication state change
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <DollarSign className="w-8 h-8 text-black" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">CobraBotPro</h1>
          <p className="text-gray-400">Sistema de gestión de cobranzas</p>
        </div>
        
        {isSignUp ? (
          <SignUpForm
            onSuccess={handleAuthSuccess}
            onSwitchToLogin={() => setIsSignUp(false)}
          />
        ) : (
          <LoginForm
            onSuccess={handleAuthSuccess}
            onSwitchToSignUp={() => setIsSignUp(true)}
          />
        )}
      </div>
    </div>
  )
}