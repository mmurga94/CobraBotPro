import { useCallback, useState } from 'react'
import { AppState } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { EmailForwarding, emailForwardingApi } from '../api/emailForwardingApi'

// La pantalla abierta pregunta seguido: la confirmación de Gmail llega segundos después de que el usuario agrega
// la dirección, y el primer correo del filtro igual. También cuando ya llegó algún correo (uno reenviado a mano
// para probar, o el de otra cuenta): Gmail igual pide confirmar la cuenta que se agrega.
const POLL_MS = 5000

/**
 * @param poll Preguntar seguido mientras la pantalla está abierta. "Sincronizar correo" solo muestra el estado:
 * el seguimiento lo hace la pantalla del reenvío, donde el usuario lo está configurando.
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

  useFocusEffect(
    useCallback(() => {
      if (!poll) return
      // Con la app minimizada (el usuario está en Gmail) no pregunta: al volver, la siguiente vuelta lo trae.
      const id = setInterval(() => {
        if (AppState.currentState === 'active') void refetch()
      }, POLL_MS)
      return () => clearInterval(id)
    }, [refetch, poll]),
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
