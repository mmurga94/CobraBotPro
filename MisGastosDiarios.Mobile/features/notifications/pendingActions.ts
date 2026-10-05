import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'
import { notifyExpensesChanged } from '@/features/expenses/expensesStore'
import { pendingExpensesApi } from '@/features/pending/api/pendingExpensesApi'
import { notifyPendingChanged } from '@/features/pending/pendingStore'

// Botones de las push de consumos detectados. El backend elige la categoría al enviar la push
// (IngestGmailMessagesHandler): con categoría automática o duplicado → Descartar · Guardar · Editar;
// consumo nuevo sin categoría → Descartar · Asignar categoría.
//
// Solo Android: ahí "Guardar" y "Descartar" corren sin abrir la app (con la app cerrada, vía la task
// de expo-task-manager). iOS no corre JS en background para estas respuestas, así que allá la push
// queda sin botones y el tap abre /pending.
const CATEGORY_REVIEW = 'pending-review'
const CATEGORY_UNCATEGORIZED = 'pending-uncategorized'

const ACTION_SAVE = 'save'
const ACTION_DISCARD = 'discard'

const BACKGROUND_TASK = 'pending-expense-notification-actions'

export type PendingPushData = { action?: string; pendingExpenseId?: number | null }

/**
 * Data de la push. Los listeners reciben `data` ya parseado; la task de background recibe el
 * payload crudo de Expo, con el JSON en `dataString`.
 */
export function readPendingPushData(content: { data?: unknown; dataString?: unknown }): PendingPushData | undefined {
  if (content.data) return content.data as PendingPushData
  if (typeof content.dataString !== 'string') return undefined
  try {
    return JSON.parse(content.dataString)
  } catch {
    return undefined
  }
}

// La misma respuesta puede llegar dos veces (task de background + listener, si el proceso seguía
// vivo): se procesa una sola.
const handledResponses = new Set<string>()

async function handleBackgroundAction(response: Notifications.NotificationResponse) {
  const { actionIdentifier, notification } = response
  if (actionIdentifier !== ACTION_SAVE && actionIdentifier !== ACTION_DISCARD) return

  const data = readPendingPushData(notification.request.content as { data?: unknown; dataString?: unknown })
  if (data?.action !== 'review-pending' || !data.pendingExpenseId) return

  const key = `${notification.request.identifier}:${actionIdentifier}`
  if (handledResponses.has(key)) return
  handledResponses.add(key)

  try {
    if (actionIdentifier === ACTION_SAVE) {
      // Sin body: el backend usa la categoría sugerida y los datos del correo.
      await pendingExpensesApi.confirm(data.pendingExpenseId, {})
      notifyExpensesChanged()
    } else {
      await pendingExpensesApi.discard(data.pendingExpenseId)
    }
    await Notifications.dismissNotificationAsync(notification.request.identifier)
    notifyPendingChanged()
  } catch {
    // La push queda en la bandeja: el usuario puede tocarla y resolverlo en la revisión.
    handledResponses.delete(key)
  }
}

/** Quita de la bandeja las push de un consumo que ya se resolvió (guardado o descartado). */
export async function dismissPendingNotifications(pendingExpenseId: number) {
  try {
    const presented = await Notifications.getPresentedNotificationsAsync()
    await Promise.all(presented
      .filter(n => readPendingPushData(n.request.content)?.pendingExpenseId === pendingExpenseId)
      .map(n => Notifications.dismissNotificationAsync(n.request.identifier)))
  } catch {
    // Best-effort: si queda la push, tocarla abre una revisión sin ese consumo.
  }
}

// Se define en el scope del módulo porque expo-task-manager lo exige: con la app cerrada, Android
// levanta el bundle en background solo para correr esta task.
TaskManager.defineTask<Notifications.NotificationTaskPayload>(BACKGROUND_TASK, async ({ data }) => {
  if (data && 'actionIdentifier' in data) await handleBackgroundAction(data)
})

/**
 * Registra los botones y los handlers de "Guardar"/"Descartar". Se llama al cargar el bundle
 * (index.ts), incluso en background, porque la push puede llegar antes de abrir la app.
 */
export function setupPendingNotificationActions() {
  if (Platform.OS !== 'android') return

  void Notifications.setNotificationCategoryAsync(CATEGORY_REVIEW, [
    { identifier: ACTION_DISCARD, buttonTitle: 'Descartar', options: { opensAppToForeground: false } },
    { identifier: ACTION_SAVE, buttonTitle: 'Guardar', options: { opensAppToForeground: false } },
    { identifier: 'edit', buttonTitle: 'Editar', options: { opensAppToForeground: true } },
  ])
  void Notifications.setNotificationCategoryAsync(CATEGORY_UNCATEGORIZED, [
    { identifier: ACTION_DISCARD, buttonTitle: 'Descartar', options: { opensAppToForeground: false } },
    { identifier: 'assign-category', buttonTitle: 'Asignar categoría', options: { opensAppToForeground: true } },
  ])

  // App cerrada o en background → task. App en primer plano → listener (la task no corre).
  void Notifications.registerTaskAsync(BACKGROUND_TASK)
  Notifications.addNotificationResponseReceivedListener(response => void handleBackgroundAction(response))
}
