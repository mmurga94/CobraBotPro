import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'
import { notifyPendingChanged } from '@/features/pending/pendingStore'
import { resolvePending, resolvePendingByToken } from '@/features/pending/resolvePending'
import { PendingAlarmPush, ringPendingAlarm } from '@/features/pendingAlarm/androidAlarm'

// Notificaciones de consumos detectados, con botones como las de WhatsApp (solo Android). La misma tarea hace
// sonar la alarma de consumos pendientes (features/pendingAlarm/androidAlarm.ts).
//
// Android no muestra botones en las push "normales" (con título) cuando la app está en segundo plano:
// esas las pinta el sistema directamente. Por eso el backend manda a Android una push silenciosa, solo
// con datos, y la app arma la notificación ella misma (presentPendingNotification), con botones según
// la categoría que eligió el backend (BankEmailIngestor):
// - con categoría automática o duplicado → Descartar · Guardar · Editar
// - consumo nuevo sin categoría → Descartar · Asignar categoría
//
// La tarea de expo-task-manager corre con la app abierta, minimizada y cerrada: arma la notificación
// cuando llega la push y resuelve "Guardar"/"Descartar" sin abrir nada. iOS no corre JS en background
// para esto: allá el backend manda la push normal, sin botones, y el tap abre /pending.

// Sin "-" ni ":": expo-notifications advierte que con esos caracteres las categorías pueden no funcionar.
const CATEGORY_REVIEW = 'pendingReview'
const CATEGORY_UNCATEGORIZED = 'pendingUncategorized'

const ACTION_SAVE = 'save'
const ACTION_DISCARD = 'discard'

// Canal de Android de los consumos (lo crea pushToken.ts al registrar el dispositivo).
const EXPENSES_CHANNEL_ID = 'expenses'

const BACKGROUND_TASK = 'pending-expense-notification-actions'

export type PendingPushData = {
  action?: string
  pendingExpenseId?: number | null
  /** Firmado por el servidor: guarda o descarta solo este consumo, aunque la sesión haya vencido. */
  actionToken?: string | null
}

/**
 * Lo que manda el backend en la push silenciosa: además de los datos, cómo mostrarla y el consumo
 * completo, que la revisión usa para mostrar la card sin esperar al servidor.
 */
type SilentPendingPush = PendingPushData & {
  title?: string
  body?: string
  categoryId?: string | null
  expense?: unknown
}

/**
 * Data de la notificación. Los listeners reciben `data` ya parseado; la tarea de background recibe el
 * payload crudo, con el JSON en `dataString`.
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

let categoriesReady: Promise<unknown> = Promise.resolve()

async function presentPendingNotification(push: SilentPendingPush) {
  // Si la app arrancó solo para esto (estaba cerrada), los botones se registran en este mismo arranque.
  await categoriesReady.catch(() => {})
  await Notifications.scheduleNotificationAsync({
    // Mismo id por consumo: si la push llega dos veces, reemplaza la notificación en vez de duplicarla.
    identifier: push.pendingExpenseId ? `pending-expense-${push.pendingExpenseId}` : undefined,
    content: {
      title: push.title,
      body: push.body,
      data: {
        action: push.action,
        pendingExpenseId: push.pendingExpenseId ?? null,
        actionToken: push.actionToken ?? null,
        expense: push.expense ?? null,
      },
      categoryIdentifier: push.categoryId ?? undefined,
      sound: 'default',
    },
    trigger: { channelId: EXPENSES_CHANNEL_ID },
  })
  notifyPendingChanged()
}

// La misma respuesta puede llegar dos veces (tarea de background + listener, si el proceso seguía
// vivo): se procesa una sola.
const handledResponses = new Set<string>()

// Lo que se está haciendo en segundo plano. Con la app cerrada, expo-task-manager apaga el JS 2 segundos después de que
// termina la primera tarea, aunque haya otras a medias: tocar "Guardar" en dos notificaciones seguidas cortaba el
// segundo. Por eso ninguna tarea termina hasta que no quede nada en curso.
const inProgress = new Set<Promise<void>>()

function track(work: Promise<void>) {
  const tracked = work
    .catch(e => console.warn('Notificación de consumo:', e))
    .finally(() => { inProgress.delete(tracked) })
  inProgress.add(tracked)
}

async function handleBackgroundAction(response: Notifications.NotificationResponse) {
  const { actionIdentifier, notification } = response
  if (actionIdentifier !== ACTION_SAVE && actionIdentifier !== ACTION_DISCARD) return

  const { content, identifier } = notification.request
  const data = readPendingPushData(content as { data?: unknown; dataString?: unknown })
  if (data?.action !== 'review-pending' || !data.pendingExpenseId) return

  const key = `${identifier}:${actionIdentifier}`
  if (handledResponses.has(key)) return
  handledResponses.add(key)

  // Se quita de la bandeja antes de llamar al servidor: con la app cerrada, Android puede congelar el
  // proceso apenas termina el toque, y si se esperaba la respuesta el consumo quedaba resuelto pero la
  // notificación seguía ahí.
  await Notifications.dismissNotificationAsync(identifier).catch(() => {})

  try {
    // Guardar va sin datos: el backend usa la categoría sugerida y los del correo.
    const saves = actionIdentifier === ACTION_SAVE
    if (data.actionToken) {
      await resolvePendingByToken(data.pendingExpenseId, data.actionToken, saves ? 'save' : 'discard')
    } else {
      // Las que mandó un backend anterior no traen token: van con la sesión.
      await resolvePending(data.pendingExpenseId, saves ? {} : null)
    }
  } catch {
    // Falló: vuelve a mostrarla para reintentar o tocarla y resolverlo en la revisión.
    handledResponses.delete(key)
    await presentPendingNotification({
      ...data,
      title: content.title ?? undefined,
      body: content.body ?? undefined,
      categoryId: content.categoryIdentifier,
    }).catch(() => {})
  }
}

/** Quita de la bandeja las notificaciones de un consumo que ya se resolvió (guardado o descartado). */
export async function dismissPendingNotifications(pendingExpenseId: number) {
  try {
    const presented = await Notifications.getPresentedNotificationsAsync()
    await Promise.all(presented
      .filter(n => readPendingPushData(n.request.content)?.pendingExpenseId === pendingExpenseId)
      .map(n => Notifications.dismissNotificationAsync(n.request.identifier)))
  } catch {
    // Best-effort: si queda la notificación, tocarla abre una revisión sin ese consumo.
  }
}

/**
 * Quita de la bandeja las notificaciones de consumos que ya no están pendientes (resueltos desde otro
 * lado, o desde un botón cuya respuesta no alcanzó a limpiarla).
 */
export async function dismissResolvedPendingNotifications(pendingExpenseIds: number[]) {
  try {
    const pending = new Set(pendingExpenseIds)
    const presented = await Notifications.getPresentedNotificationsAsync()
    await Promise.all(presented
      .filter(n => {
        const data = readPendingPushData(n.request.content)
        return data?.action === 'review-pending' && !!data.pendingExpenseId && !pending.has(data.pendingExpenseId)
      })
      .map(n => Notifications.dismissNotificationAsync(n.request.identifier)))
  } catch {
    // Best-effort, igual que dismissPendingNotifications.
  }
}

// Se define en el scope del módulo porque expo-task-manager lo exige: con la app cerrada, Android
// levanta el bundle en background solo para correr esta tarea.
TaskManager.defineTask<Notifications.NotificationTaskPayload>(BACKGROUND_TASK, async ({ data }) => {
  if (data) track(handleTask(data))
  while (inProgress.size > 0) await Promise.all(inProgress)
})

async function handleTask(data: Notifications.NotificationTaskPayload) {
  // Tocaron un botón de la notificación.
  if ('actionIdentifier' in data) {
    await handleBackgroundAction(data)
    return
  }

  // Llegó una push. Solo se arma la notificación de las silenciosas de consumos y de la alarma: las
  // demás ya las muestra el sistema.
  const push = readPendingPushData(data.data) as (SilentPendingPush & PendingAlarmPush) | undefined
  if (push?.action === 'review-pending' && push.title) await presentPendingNotification(push)
  if (push?.action === 'pending-alarm') await ringPendingAlarm(push)
}

/**
 * Registra los botones y la tarea. Se llama al cargar el bundle (index.ts), incluso en background,
 * porque la push puede llegar antes de abrir la app.
 */
export function setupPendingNotificationActions() {
  if (Platform.OS !== 'android') return

  categoriesReady = Promise.all([
    Notifications.setNotificationCategoryAsync(CATEGORY_REVIEW, [
      { identifier: ACTION_DISCARD, buttonTitle: 'Descartar', options: { opensAppToForeground: false } },
      { identifier: ACTION_SAVE, buttonTitle: 'Guardar', options: { opensAppToForeground: false } },
      { identifier: 'edit', buttonTitle: 'Editar', options: { opensAppToForeground: true } },
    ]),
    Notifications.setNotificationCategoryAsync(CATEGORY_UNCATEGORIZED, [
      { identifier: ACTION_DISCARD, buttonTitle: 'Descartar', options: { opensAppToForeground: false } },
      { identifier: 'assignCategory', buttonTitle: 'Asignar categoría', options: { opensAppToForeground: true } },
    ]),
  ])

  // App cerrada o en background → tarea. App en primer plano → listener (con la app al frente,
  // expo-notifications no corre la tarea para los botones).
  void Notifications.registerTaskAsync(BACKGROUND_TASK)
  Notifications.addNotificationResponseReceivedListener(response => track(handleBackgroundAction(response)))
}
