import { notifyExpensesChanged } from '@/features/expenses/expensesStore'
import { pendingExpensesApi } from './api/pendingExpensesApi'
import { notifyPendingChanged } from './pendingStore'
import { ConfirmPendingExpenseDto } from './types'

// Lo que responde el backend al confirmar un consumo que ya no está pendiente.
const ALREADY_PROCESSED = 'Este gasto pendiente ya fue procesado.'

// Los que se están guardando o descartando, y los que ya quedaron: no se muestran más como pendientes, aunque una
// lista pedida antes todavía los traiga. Si falla, salen de acá y vuelven a los pendientes.
const resolutions = new Map<number, Promise<void>>()

/**
 * Guarda (`dto`) o descarta (`null`) un consumo detectado. Desde que se llama deja de estar pendiente en la app, así
 * que no hace falta esperar la respuesta; si falla, lanza y el consumo vuelve a los pendientes.
 */
export function resolvePending(id: number, dto: ConfirmPendingExpenseDto | null): Promise<void> {
  return resolveOnce(id, !!dto, () => (dto ? pendingExpensesApi.confirm(id, dto) : pendingExpensesApi.discard(id)))
}

/** Igual, desde un botón de la notificación: con el token que trajo, que no depende de la sesión. */
export function resolvePendingByToken(id: number, token: string, action: 'save' | 'discard'): Promise<void> {
  return resolveOnce(id, action === 'save', () => (
    action === 'save' ? pendingExpensesApi.confirmByToken(token) : pendingExpensesApi.discardByToken(token)
  ))
}

function resolveOnce(id: number, savesExpense: boolean, request: () => Promise<void>): Promise<void> {
  // Ya se está resolviendo desde otro lado (p. ej. el botón de la notificación y la revisión a la vez).
  const current = resolutions.get(id)
  if (current) return current

  const resolution = send(id, savesExpense, request)
  resolutions.set(id, resolution)
  return resolution
}

async function send(id: number, savesExpense: boolean, request: () => Promise<void>) {
  try {
    await request()
  } catch (e) {
    // Un reintento después de que se perdió la respuesta: ya había quedado la primera vez.
    if (!(e instanceof Error && e.message === ALREADY_PROCESSED)) {
      resolutions.delete(id)
      notifyPendingChanged()
      throw e
    }
  }
  if (savesExpense) notifyExpensesChanged()
  notifyPendingChanged()
}

/** Quita de una lista de pendientes los que ya se guardaron o descartaron acá. */
export function withoutResolved<T extends { id: number }>(pending: T[]): T[] {
  return pending.filter(p => !resolutions.has(p.id))
}
