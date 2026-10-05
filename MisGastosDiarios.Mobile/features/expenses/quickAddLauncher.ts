import { AppState } from 'react-native'
import { isQuickReviewOpen } from '@/features/pending/quickReview/quickReviewState'

// Cuándo se abre el alta rápida, lo primero que ve el usuario al abrir la app (la abre (tabs)/_layout):
// - 'launch': se montó la UI principal. Pasa al arrancar la app y también cuando Android recrea la
//   pantalla con el proceso todavía vivo, como al cerrarla deslizando desde recientes y volver a
//   abrirla. Por eso no alcanza con una marca de "ya se mostró" que viva lo que vive el proceso.
// - 'resume': la app volvió a primer plano después de RESUME_AFTER_MS minimizada.
export type QuickAddReason = 'launch' | 'resume'

// Menos que esto es ir y volver de otra app (el banco, la cámara) y no debe interrumpir.
const RESUME_AFTER_MS = 10 * 60 * 1000

let pending: QuickAddReason | null = null
const listeners = new Set<() => void>()

export function requestQuickAdd(reason: QuickAddReason) {
  pending = reason
  listeners.forEach(listener => listener())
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
  // Si lo que volvió a primer plano es la revisión rápida de una push (otra Activity del mismo
  // runtime), no se abre nada encima. Se espera un instante porque esa Activity se marca al arrancar
  // y el evento de AppState puede llegar antes.
  setTimeout(() => {
    if (!isQuickReviewOpen()) requestQuickAdd('resume')
  }, 500)
})
