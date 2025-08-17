import type { ReactNode } from 'react'
import { useAuthState } from '../../features/auth/hooks/useAuthState'

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  // Initialize auth state on mount
  useAuthState()
  
  return <>{children}</>
}