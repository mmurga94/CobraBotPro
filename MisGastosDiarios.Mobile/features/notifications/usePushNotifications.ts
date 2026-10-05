import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { suppressQuickAdd } from '@/features/expenses/quickAddLauncher'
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

// Tocar la notificación o sus botones "Editar"/"Asignar categoría" abre la revisión del consumo.
const OPEN_REVIEW_ACTIONS = [Notifications.DEFAULT_ACTION_IDENTIFIER, 'edit', 'assignCategory']

type PendingTapData = { action?: string; pendingExpenseId?: number | null; expense?: unknown }

function pendingTapData(response: Notifications.NotificationResponse | null | undefined): PendingTapData | undefined {
  if (!response || !OPEN_REVIEW_ACTIONS.includes(response.actionIdentifier)) return undefined
  const data = response.notification.request.content.data as PendingTapData | undefined
  return data?.action === 'review-pending' ? data : undefined
}

/**
 * La app se abrió por un toque en una notificación de consumo que todavía no se llevó a la revisión:
 * el alta rápida del arranque no debe taparla.
 */
export function hasUnhandledPendingTap(): boolean {
  const response = Notifications.getLastNotificationResponse()
  return !!pendingTapData(response) && response?.notification.request.identifier !== handledResponseId
}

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

  // Tap en la notificación → revisión de ese consumo. La notificación trae el consumo completo, así
  // que la card se muestra al instante, sin esperar a pedir la lista (ver PendingReview).
  // Se usa el último response y no un listener porque, con la app cerrada, el tap llega antes de
  // que haya sesión y suscripción (enabled) y el listener se lo perdía: la app abría en Gastos.
  const lastResponse = Notifications.useLastNotificationResponse()
  useEffect(() => {
    if (!enabled || !lastResponse) return
    const data = pendingTapData(lastResponse)
    if (!data || lastResponse.notification.request.identifier === handledResponseId) return
    handledResponseId = lastResponse.notification.request.identifier
    suppressQuickAdd()

    router.push({
      pathname: '/pending',
      params: {
        ...(data.pendingExpenseId ? { id: String(data.pendingExpenseId) } : {}),
        ...(data.expense ? { seed: JSON.stringify(data.expense) } : {}),
      },
    })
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
