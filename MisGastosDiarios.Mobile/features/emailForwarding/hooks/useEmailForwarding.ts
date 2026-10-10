import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { EmailForwarding, emailForwardingApi } from '../api/emailForwardingApi'

// Mientras el reenvío todavía no funciona, la pantalla abierta pregunta seguido: la confirmación de Gmail
// llega segundos después de que el usuario agrega la dirección, y el primer correo del filtro igual.
const POLL_MS = 5000

/**
 * @param poll Preguntar seguido mientras el reenvío todavía no funciona. "Sincronizar correo" solo muestra el
 * estado: el seguimiento lo hace la pantalla del reenvío, donde el usuario lo está configurando.
 */
export function useEmailForwarding({ poll = true }: { poll?: boolean } = {}) {
  const [data, setData] = useState<EmailForwarding | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    try {
      setData(await emailForwardingApi.get())
      setError(null)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { void refetch() }, [refetch]))

  const waiting = poll && data !== null && !data.lastEmailReceivedAt

  useFocusEffect(
    useCallback(() => {
      if (!waiting) return
      const id = setInterval(() => void refetch(), POLL_MS)
      return () => clearInterval(id)
    }, [refetch, waiting]),
  )

  /** Lanza si falla: la pantalla lo avisa, porque la dirección vieja sigue en pantalla. */
  const regenerate = useCallback(async () => {
    setIsRegenerating(true)
    try {
      setData(await emailForwardingApi.regenerate())
    } finally {
      setIsRegenerating(false)
    }
  }, [])

  /** Si falla, el aviso de confirmar sigue en pantalla y se puede volver a tocar: no hay nada que avisar. */
  const confirmationOpened = useCallback(async () => {
    try {
      setData(await emailForwardingApi.confirmationOpened())
    } catch {
      // Sin red: el próximo refetch lo deja como esté en el servidor.
    }
  }, [])

  return { data, isLoading, isRegenerating, error, refetch, regenerate, confirmationOpened }
}
