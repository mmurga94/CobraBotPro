import { Session, User } from '@supabase/supabase-js'

export interface LoginCredentials {
  email: string
  password: string
}

export interface AuthState {
  user: User | null
  session: Session | null
  /** true si la app arrancó con una sesión guardada (no se acaba de loguear en esta ejecución). */
  sessionRestored: boolean
  initializing: boolean
  loading: boolean
  error: string | null
}

export interface AuthContextType extends AuthState {
  signIn: (credentials: LoginCredentials) => Promise<void>
  signUp: (credentials: LoginCredentials) => Promise<void>
  signOut: () => Promise<void>
  clearError: () => void
  resetPassword: (email: string) => Promise<{ error: string | null }>
}
