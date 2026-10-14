import { createContext, useContext, useEffect, useState } from 'react'
import { router } from 'expo-router'
import { LANDING_URL } from '@/constants/legalLinks'
import { supabase } from '@/lib/supabase'
import { clearPersistedCaches } from '@/lib/persistedCache'
import { AuthContextType, AuthState, LoginCredentials } from './types'

// Tiene que estar en las Redirect URLs de Supabase (Authentication → URL Configuration): si no, Supabase manda al
// Site URL.
const PASSWORD_RESET_URL = `${LANDING_URL}/reset-password.html`

const AuthContext = createContext<AuthContextType | null>(null)

function translateAuthError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Correo o contraseña incorrectos'
  if (m.includes('email not confirmed')) return 'Debes confirmar tu email antes de iniciar sesión'
  if (m.includes('already registered') || m.includes('already been registered')) return 'Ya existe una cuenta con este correo'
  if (m.includes('password should be at least')) return 'La contraseña debe tener al menos 6 caracteres'
  if (m.includes('unable to validate email') || m.includes('invalid format')) return 'El correo no tiene un formato válido'
  if (m.includes('rate limit')) return 'Demasiados intentos. Espera un momento e intenta de nuevo'
  if (m.includes('network') || m.includes('failed to fetch')) return 'Error de conexión. Revisa tu internet e intenta de nuevo'
  return message
}

const initialState: AuthState = {
  user: null,
  session: null,
  sessionRestored: false,
  initializing: true,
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
        sessionRestored: !!session,
        user: session?.user ?? null,
        initializing: false,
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
      error: error ? translateAuthError(error.message) : null,
    }))
  }

  async function signUp({ email, password }: LoginCredentials) {
    setState(prev => ({ ...prev, loading: true, error: null }))
    const { error } = await supabase.auth.signUp({ email, password })
    setState(prev => ({
      ...prev,
      loading: false,
      error: error ? translateAuthError(error.message) : null,
    }))
  }

  async function signOut() {
    setState(prev => ({ ...prev, loading: true }))
    await supabase.auth.signOut()
    clearPersistedCaches()
    setState({ ...initialState, loading: false })
    router.replace('/onboarding')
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
