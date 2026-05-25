import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { AuthContextType, AuthState, LoginCredentials } from './types'

const PASSWORD_RESET_URL = 'https://gentle-dune-059a33910.7.azurestaticapps.net/reset-password.html'

const AuthContext = createContext<AuthContextType | null>(null)

const initialState: AuthState = {
  user: null,
  session: null,
  loading: true,
  error: null,
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setState(prev => ({
        ...prev,
        session,
        user: session?.user ?? null,
        loading: false,
      }))
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setState(prev => ({
        ...prev,
        session,
        user: session?.user ?? null,
      }))
    })

    return () => subscription.unsubscribe()
  }, [])

  async function signIn({ email, password }: LoginCredentials) {
    setState(prev => ({ ...prev, loading: true, error: null }))
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setState(prev => ({
      ...prev,
      loading: false,
      error: error ? error.message : null,
    }))
  }

  async function signUp({ email, password }: LoginCredentials) {
    setState(prev => ({ ...prev, loading: true, error: null }))
    const { error } = await supabase.auth.signUp({ email, password })
    setState(prev => ({
      ...prev,
      loading: false,
      error: error ? error.message : null,
    }))
  }

  async function signOut() {
    setState(prev => ({ ...prev, loading: true }))
    await supabase.auth.signOut()
    setState({ ...initialState, loading: false })
  }

  function clearError() {
    setState(prev => ({ ...prev, error: null }))
  }

  async function resetPassword(email: string): Promise<{ error: string | null }> {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: PASSWORD_RESET_URL,
    })
    return { error: error ? error.message : null }
  }

  return (
    <AuthContext.Provider value={{ ...state, signIn, signUp, signOut, clearError, resetPassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
