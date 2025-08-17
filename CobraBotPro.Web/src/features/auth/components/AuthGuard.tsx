import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthState } from '../hooks/useAuthState'

interface AuthGuardProps {
  children: ReactNode
  redirectTo?: string
}

export const AuthGuard = ({ children, redirectTo = '/login' }: AuthGuardProps) => {
  const { isAuthenticated, loading } = useAuthState()
  const location = useLocation()

  // Show loading spinner or placeholder while checking auth state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // If not authenticated, redirect to login with return URL
  if (!isAuthenticated) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />
  }

  // If authenticated, render the protected content
  return <>{children}</>
}