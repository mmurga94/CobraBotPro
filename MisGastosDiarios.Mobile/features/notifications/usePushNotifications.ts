import { useEffect, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { gmailApi } from '@/features/gmail/api/gmailApi'
import { notifyPendingChanged } from '@/features/pending/pendingStore'
import { registerPushToken } from './pushToken'

// El push es el camino principal; el sync al volver a foreground es solo la red de seguridad
// por si se perdió una notificación, así que no hace falta que corra seguido.
const SYNC_THROTTLE_MS = 5 * 60 * 1000
let lastSyncAt = 0

// Último tap ya enrutado, para no volver a navegar si el hook se remonta. No se limpia el response
// nativo porque el alta del arranque lo consulta para no taparle /pending (ver (tabs)/_layout).
let handledResponseId: string | null = null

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

  // Tap en la notificación → pantalla de revisión, abierta en el consumo de la push. Solo iOS: en
  // Android el tap abre la revisión rápida (QuickReviewApp) sin abrir la app, y como comparte el
  // runtime de JS con la app, acá hay que ignorarlo para no navegar a /pending por detrás.
  // Se usa el último response y no un listener porque, con la app cerrada, el tap llega antes de
  // que haya sesión y suscripción (enabled) y el listener se lo perdía: la app abría en Gastos.
  const lastResponse = Notifications.useLastNotificationResponse()
  useEffect(() => {
    if (Platform.OS === 'android' || !enabled || !lastResponse) return
    if (lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return
    if (lastResponse.notification.request.identifier === handledResponseId) return
    handledResponseId = lastResponse.notification.request.identifier

    const data = lastResponse.notification.request.content.data as
      { action?: string; pendingExpenseId?: number | null } | undefined
    if (data?.action !== 'review-pending') return

    router.push(data.pendingExpenseId
      ? { pathname: '/pending', params: { id: String(data.pendingExpenseId) } }
      : '/pending')
  }, [enabled, lastResponse, router])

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
