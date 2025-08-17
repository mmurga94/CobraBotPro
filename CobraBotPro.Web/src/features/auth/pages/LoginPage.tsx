import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { LoginForm } from '../components/LoginForm'
import { SignUpForm } from '../components/SignUpForm'
import { useAuthState } from '../hooks/useAuthState'

export const LoginPage = () => {
  const [isSignUp, setIsSignUp] = useState(false)
  const { isAuthenticated } = useAuthState()
  const location = useLocation()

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
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">CobraBotPro</h1>
          <p className="text-gray-600">Sistema de gestión de cobranzas</p>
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