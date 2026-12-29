import { apiClient } from '@/lib/apiClient'
import { ConfirmPendingExpenseDto, PendingExpense, PendingExpenseEmail } from '../types'

// Se envían sin que el usuario espere la respuesta: sin límite, con mala señal nunca se sabría que fallaron. Un minuto
// y no menos, para que no vuelva a los pendientes uno que el servidor todavía está guardando.
const RESOLVE_TIMEOUT_MS = 60_000

export const pendingExpensesApi = {
  getPending: (): Promise<PendingExpense[]> =>
    apiClient.get('/pending-expenses'),
  confirm: (id: number, data: ConfirmPendingExpenseDto): Promise<void> =>
    apiClient.post(`/pending-expenses/${id}/confirm`, data, RESOLVE_TIMEOUT_MS),
  discard: (id: number): Promise<void> =>
    apiClient.post(`/pending-expenses/${id}/discard`, {}, RESOLVE_TIMEOUT_MS),
  // Desde la notificación: con el token que trajo (de ese consumo), sin sesión. Guardar usa los datos del correo.
  confirmByToken: (token: string): Promise<void> =>
    apiClient.postWithoutSession('/pending-expenses/confirm/by-token', { token }, RESOLVE_TIMEOUT_MS),
  discardByToken: (token: string): Promise<void> =>
    apiClient.postWithoutSession('/pending-expenses/discard/by-token', { token }, RESOLVE_TIMEOUT_MS),
  getEmail: (id: number): Promise<PendingExpenseEmail> =>
    apiClient.get(`/pending-expenses/${id}/email`),
}
