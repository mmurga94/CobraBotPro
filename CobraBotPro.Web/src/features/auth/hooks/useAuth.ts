import { useAtom } from 'jotai'
import { useCallback } from 'react'
import { authApi } from '../api/authApi'
import {
  userAtom,
  sessionAtom,
  authLoadingAtom,
  authErrorAtom,
  setAuthErrorAtom,
  setAuthLoadingAtom,
  setAuthDataAtom,
  clearAuthErrorAtom
} from '../atoms/authAtoms'
import type { LoginCredentials, SignUpCredentials } from '../types/authTypes'

export const useAuth = () => {
  const [user] = useAtom(userAtom)
  const [session] = useAtom(sessionAtom)
  const [loading] = useAtom(authLoadingAtom)
  const [error] = useAtom(authErrorAtom)
  const [, setAuthError] = useAtom(setAuthErrorAtom)
  const [, setAuthLoading] = useAtom(setAuthLoadingAtom)
  const [, setAuthData] = useAtom(setAuthDataAtom)
  const [, clearError] = useAtom(clearAuthErrorAtom)

  const signIn = useCallback(async (credentials: LoginCredentials) => {
    try {
      setAuthLoading(true)
      clearError()
      
      const { user, session } = await authApi.signIn(credentials)
      setAuthData({ user, session })
      window.location.reload()
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Login failed')
      throw error
    } finally {
      setAuthLoading(false)
    }
  }, [setAuthLoading, clearError, setAuthData, setAuthError])

  const signUp = useCallback(async (credentials: SignUpCredentials) => {
    try {
      setAuthLoading(true)
      clearError()
      
      const { user, session } = await authApi.signUp(credentials)
      setAuthData({ user, session })
      window.location.reload()
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Sign up failed')
      throw error
    } finally {
      setAuthLoading(false)
    }
  }, [setAuthLoading, clearError, setAuthData, setAuthError])

  const signOut = useCallback(async () => {
    try {
      setAuthLoading(true)
      clearError()

      await authApi.signOut()
      setAuthData({ user: null, session: null })
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Sign out failed')
      throw error
    } finally {
      setAuthLoading(false)
    }
  }, [setAuthLoading, clearError, setAuthData, setAuthError])

  const clearAuthError = useCallback(() => {
    clearError()
  }, [clearError])

  return {
    user,
    session,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    clearError: clearAuthError,
    isAuthenticated: !!(user && session)
  }
}