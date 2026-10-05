import { AppState } from 'react-native'

// Cuándo se abre el alta rápida, lo primero que ve el usuario al abrir la app (la abre (tabs)/_layout):
// - 'launch': se montó la UI principal. Pasa al arrancar la app y también cuando Android recrea la
//   pantalla con el proceso todavía vivo, como al cerrarla deslizando desde recientes y volver a
//   abrirla. Por eso no alcanza con una marca de "ya se mostró" que viva lo que vive el proceso.
// - 'resume': la app volvió a primer plano después de RESUME_AFTER_MS minimizada.
export type QuickAddReason = 'launch' | 'resume'

// Menos que esto es ir y volver de otra app (el banco, la cámara) y no debe interrumpir.
const RESUME_AFTER_MS = 10 * 60 * 1000

// Tras abrir la app desde una notificación de consumo, el alta no debe tapar la revisión.
const SUPPRESS_AFTER_NOTIFICATION_MS = 5000

let pending: QuickAddReason | null = null
let suppressedUntil = 0
const listeners = new Set<() => void>()

export function requestQuickAdd(reason: QuickAddReason) {
  if (Date.now() < suppressedUntil) return
  pending = reason
  listeners.forEach(listener => listener())
}

/** La app se abrió desde una notificación de consumo: se descarta el alta pendiente y la que llegue enseguida. */
export function suppressQuickAdd() {
  pending = null
  suppressedUntil = Date.now() + SUPPRESS_AFTER_NOTIFICATION_MS
}

/** Devuelve el pedido pendiente, si hay, y lo descarta. */
export function takeQuickAddRequest(): QuickAddReason | null {
  const reason = pending
  pending = null
  return reason
}

export function subscribeQuickAddRequests(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// A nivel de módulo y no en un componente: tiene que seguir escuchando aunque la pantalla principal
// se destruya y se vuelva a crear.
let backgroundAt: number | null = null
AppState.addEventListener('change', state => {
  if (state === 'background') {
    backgroundAt = Date.now()
    return
  }
  if (state !== 'active' || backgroundAt === null) return
  const away = Date.now() - backgroundAt
  backgroundAt = null
  if (away < RESUME_AFTER_MS) return
  // Un instante de espera: si la app volvió por un toque en una notificación, ese toque llega justo
  // después y suspende el alta (suppressQuickAdd) para no tapar la revisión del consumo.
  setTimeout(() => requestQuickAdd('resume'), 500)
})
