import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { OUTLOOK_REDIRECT_URL, outlookApi, OutlookConnectionStatus } from '../api/outlookApi'

export function useOutlookConnection() {
  const [status, setStatus] = useState<OutlookConnectionStatus | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    try {
      setStatus(await outlookApi.getStatus())
      setError(null)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { void refetch() }, [refetch]))

  const connect = useCallback(async () => {
    setIsBusy(true)
    setError(null)
    try {
      const { consentUrl } = await outlookApi.startConnection()
      const result = await WebBrowser.openAuthSessionAsync(consentUrl, OUTLOOK_REDIRECT_URL)

      // Si cerró el navegador sin terminar (type 'cancel' o 'dismiss') no hay nada que avisar.
      if (result.type !== 'success') return

      if (result.url.includes('ok=true')) {
        await refetch()
      } else {
        // Microsoft rechazó o el usuario no dio el permiso. Las cuentas del trabajo o de estudios pueden
        // tener bloqueado conectar apps de terceros: para esas queda el reenvío.
        setError('No se pudo conectar tu cuenta. Si es del trabajo o de estudios, puede que tu organización no lo permita: usa el reenvío.')
      }
    } catch (e: any) {
      setError(e.message)
    } finally {
      setIsBusy(false)
    }
  }, [refetch])

  const disconnect = useCallback(async () => {
    setIsBusy(true)
    setError(null)
    try {
      await outlookApi.disconnect()
      await refetch()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setIsBusy(false)
    }
  }, [refetch])

  return { status, isLoading, isBusy, error, connect, disconnect, refetch }
}
