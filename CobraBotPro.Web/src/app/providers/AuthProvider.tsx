import { useEffect, type ReactNode } from 'react'
import { useSetAtom } from 'jotai'
import { useAuthState } from '../../features/auth/hooks/useAuthState'
import { settingsApi } from '../../features/settings/api/settingsApi'
import { localCurrencyAtom } from '../../features/settings/atoms/settingsAtom'

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const { isAuthenticated, loading } = useAuthState()
  const setLocalCurrency = useSetAtom(localCurrencyAtom)

  useEffect(() => {
    if (isAuthenticated && !loading) {
      settingsApi.getSettings().then((settings) => {
        if (settings?.localCurrency) {
          setLocalCurrency(settings.localCurrency)
        }
      }).catch(() => {
        // Keep default PEN if settings fetch fails
      })
    }
  }, [isAuthenticated, loading, setLocalCurrency])

  return <>{children}</>
}