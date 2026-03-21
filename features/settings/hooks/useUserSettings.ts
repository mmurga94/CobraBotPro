import { useState, useEffect } from 'react'
import { settingsApi } from '../api/settingsApi'

export function useUserSettings() {
  const [localCurrency, setLocalCurrency] = useState('PEN')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    settingsApi.getSettings()
      .then(s => setLocalCurrency(s.localCurrency))
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [])

  return { localCurrency, isLoading }
}
