import { atom } from 'jotai'
import type { User, Session } from '@supabase/supabase-js'

// Base auth atoms
export const userAtom = atom<User | null>(null)
export const sessionAtom = atom<Session | null>(null)
export const authLoadingAtom = atom<boolean>(true)
export const authErrorAtom = atom<string | null>(null)

// Derived atoms
export const isAuthenticatedAtom = atom<boolean>((get) => {
  const user = get(userAtom)
  const session = get(sessionAtom)
  return !!(user && session)
})

export const userIdAtom = atom<string | null>((get) => {
  const user = get(userAtom)
  return user?.id || null
})

// Write-only atoms for actions
export const clearAuthErrorAtom = atom(null, (_get, set) => {
  set(authErrorAtom, null)
})

export const setAuthErrorAtom = atom(null, (_get, set, error: string) => {
  set(authErrorAtom, error)
})

export const setAuthLoadingAtom = atom(null, (_get, set, loading: boolean) => {
  set(authLoadingAtom, loading)
})

export const setAuthDataAtom = atom(
  null,
  (_get, set, data: { user: User | null; session: Session | null }) => {
    set(userAtom, data.user)
    set(sessionAtom, data.session)
    set(authLoadingAtom, false)
  }
)