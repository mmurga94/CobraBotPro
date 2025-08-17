import { useAtom } from 'jotai'
import { useEffect } from 'react'
import { authApi } from '../api/authApi'
import {
  setAuthDataAtom,
  setAuthLoadingAtom,
  setAuthErrorAtom,
  userAtom,
  sessionAtom,
  authLoadingAtom,
  isAuthenticatedAtom
} from '../atoms/authAtoms'

export const useAuthState = () => {
  const [user] = useAtom(userAtom)
  const [session] = useAtom(sessionAtom)
  const [loading] = useAtom(authLoadingAtom)
  const [isAuthenticated] = useAtom(isAuthenticatedAtom)
  const [, setAuthData] = useAtom(setAuthDataAtom)
  const [, setAuthLoading] = useAtom(setAuthLoadingAtom)
  const [, setAuthError] = useAtom(setAuthErrorAtom)

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        setAuthLoading(true)
        
        // Get initial session
        const { session } = await authApi.getCurrentSession()
        
        if (session) {
          const { user } = await authApi.getCurrentUser()
          setAuthData({ user, session })
        } else {
          setAuthData({ user: null, session: null })
        }
      } catch (error) {
        console.error('Auth initialization error:', error)
        setAuthError(error instanceof Error ? error.message : 'Auth initialization failed')
        setAuthData({ user: null, session: null })
      } finally {
        setAuthLoading(false)
      }
    }

    initializeAuth()

    // Listen for auth state changes
    const { data: { subscription } } = authApi.onAuthStateChange((_event, session) => {
      if (session) {
        setAuthData({ user: session.user, session })
      } else {
        setAuthData({ user: null, session: null })
      }
      setAuthLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [setAuthData, setAuthLoading, setAuthError])

  return {
    user,
    session,
    loading,
    isAuthenticated
  }
}