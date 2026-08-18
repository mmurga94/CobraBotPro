import { useCallback, useEffect, useState } from 'react'
import * as WebBrowser from 'expo-web-browser'
import { gmailApi, GmailConnectionStatus } from '../api/gmailApi'
import { notifyPendingChanged } from '@/features/pending/pendingStore'

const REDIRECT_URL = 'misgastosdiariosmobile://gmail-connected'

export function useGmailConnection() {
  const [status, setStatus] = useState<GmailConnectionStatus | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setIsLoading(true)
    try {
      setStatus(await gmailApi.getStatus())
      setError(null)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { void refetch() }, [refetch])

  const connect = useCallback(async () => {
    setIsConnecting(true)
    setError(null)
    try {
      const { consentUrl } = await gmailApi.startConnection()
      // El backend recibe el callback de Google y luego redirige al deep link de la app.
      const result = await WebBrowser.openAuthSessionAsync(consentUrl, REDIRECT_URL)

      if (result.type === 'success' && result.url.includes('ok=true')) {
        await refetch()
      } else if (result.type === 'success') {
        setError('No se pudo conectar la cuenta. Intentá de nuevo.')
      }
    } catch (e: any) {
      setError(e.message)
    } finally {
      setIsConnecting(false)
    }
  }, [refetch])

  const disconnect = useCallback(async () => {
    setIsConnecting(true)
    setError(null)
    try {
      await gmailApi.disconnect()
      await refetch()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setIsConnecting(false)
    }
  }, [refetch])

  const sync = useCallback(async () => {
    try {
      const { created } = await gmailApi.sync()
      if (created > 0) notifyPendingChanged()
    } catch {
      // El sync es best-effort: si falla, la próxima push o el próximo foreground reintentan.
    }
  }, [])

  return { status, isLoading, isConnecting, error, connect, disconnect, sync, refetch }
}
