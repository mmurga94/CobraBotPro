import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { suppressQuickAdd } from '@/features/expenses/quickAddLauncher'
import { outlookApi } from '@/features/outlook/api/outlookApi'
import { notifyPendingChanged } from '@/features/pending/pendingStore'
import {
  ALARM_OFF_ACTION,
  PENDING_ALARM_ACTION,
  turnOffPendingAlarmToday,
} from '@/features/pendingAlarm/pendingAlarmNotifications'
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

type TapData = { action?: string; pendingExpenseId?: number | null; expense?: unknown }

// Pushes que abren una pantalla en vez de la revisión de un consumo.
const ACTION_SCREENS = new Map<string, '/email-forwarding' | '/email-sync' | '/budgets'>([
  ['email-forwarding', '/email-forwarding'], // Gmail pide confirmar el reenvío: directo a esos pasos.
  ['reconnect-outlook', '/email-sync'], // Se perdió el acceso a Outlook: ahí está "Volver a conectar".
  ['budget-alert', '/budgets'], // Un presupuesto variable llegó al 80% o a su límite (del mes o de la semana).
])

/**
 * Toques que abren una pantalla: la revisión de un consumo, la sincronización del correo cuando Gmail pide
 * confirmar el reenvío o hay que volver a conectar Outlook, o Presupuestos con el aviso de un presupuesto.
 */
function tapData(response: Notifications.NotificationResponse | null | undefined): TapData | undefined {
  if (!response) return undefined
  const data = response.notification.request.content.data as TapData | undefined
  if (data?.action === 'review-pending' && OPEN_REVIEW_ACTIONS.includes(response.actionIdentifier)) return data
  // La alarma de pendientes en un iPhone sin alarma propia: el toque abre la revisión y el botón la apaga por hoy.
  if (data?.action === PENDING_ALARM_ACTION
    && [Notifications.DEFAULT_ACTION_IDENTIFIER, ALARM_OFF_ACTION].includes(response.actionIdentifier)) return data
  if (data?.action && ACTION_SCREENS.has(data.action)
    && response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) return data
  return undefined
}

/**
 * La app se abrió por un toque en una notificación que todavía no llevó a su pantalla: el alta rápida
 * del arranque no debe taparla.
 */
export function hasUnhandledNotificationTap(): boolean {
  const response = Notifications.getLastNotificationResponse()
  return !!tapData(response) && response?.notification.request.identifier !== handledResponseId
}

// Solo Outlook necesita recuperación: lo de Gmail llega por el reenvío, que reintenta solo. Sin Outlook
// conectado, el backend responde al toque con 0.
async function syncOutlook(): Promise<void> {
  if (Date.now() - lastSyncAt < SYNC_THROTTLE_MS) return
  lastSyncAt = Date.now()
  try {
    const { created } = await outlookApi.sync()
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
    const data = tapData(lastResponse)
    if (!data || lastResponse.notification.request.identifier === handledResponseId) return
    handledResponseId = lastResponse.notification.request.identifier
    suppressQuickAdd()

    if (data.action === PENDING_ALARM_ACTION && lastResponse.actionIdentifier === ALARM_OFF_ACTION) {
      void turnOffPendingAlarmToday()
      return
    }

    const screen = data.action ? ACTION_SCREENS.get(data.action) : undefined
    if (screen) {
      // navigate y no push: Presupuestos es un tab.
      if (screen === '/budgets') router.navigate(screen)
      else router.push(screen)
      return
    }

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
    void syncOutlook()
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void syncOutlook()
    })
    return () => sub.remove()
  }, [enabled])
}
