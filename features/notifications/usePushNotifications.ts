import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { gmailApi } from '@/features/gmail/api/gmailApi'
import { notifyPendingChanged } from '@/features/pending/pendingStore'
import { registerPushToken } from './pushToken'

// El push es el camino principal; el sync al volver a foreground es solo la red de seguridad
// por si se perdió una notificación, así que no hace falta que corra seguido.
const SYNC_THROTTLE_MS = 5 * 60 * 1000
let lastSyncAt = 0

async function syncGmail(): Promise<void> {
  if (Date.now() - lastSyncAt < SYNC_THROTTLE_MS) return
  lastSyncAt = Date.now()
  try {
    const { created } = await gmailApi.sync()
    if (created > 0) notifyPendingChanged()
  } catch {
    // Best-effort: la próxima push o el próximo foreground reintentan.
  }
}

/**
 * Conecta las push de consumos detectados: registra el token, enruta el tap a la pantalla de
 * revisión y hace catch-up al volver a foreground.
 */
export function usePushNotifications(enabled: boolean) {
  const router = useRouter()
  const registeredRef = useRef(false)

  useEffect(() => {
    if (!enabled || registeredRef.current) return
    registeredRef.current = true
    void registerPushToken()
  }, [enabled])

  // Tap en la notificación → pantalla de revisión.
  useEffect(() => {
    if (!enabled) return
    const sub = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data as { action?: string } | undefined
      if (data?.action === 'review-pending') router.push('/pending')
    })
    return () => sub.remove()
  }, [enabled, router])

  // Push recibida con la app abierta: refresca el badge sin sacar al usuario de donde está.
  useEffect(() => {
    if (!enabled) return
    const sub = Notifications.addNotificationReceivedListener(() => notifyPendingChanged())
    return () => sub.remove()
  }, [enabled])

  useEffect(() => {
    if (!enabled) return
    void syncGmail()
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void syncGmail()
    })
    return () => sub.remove()
  }, [enabled])
}
