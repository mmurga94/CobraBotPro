import { apiClient } from '@/lib/apiClient'
import { ConfirmPendingExpenseDto, PendingExpense, PendingExpenseEmail } from '../types'

// Se envían sin que el usuario espere la respuesta: sin límite, con mala señal nunca se sabría que fallaron. Un minuto
// y no menos: si el consumo vuelve a los pendientes mientras el servidor todavía lo guarda, se podría guardar dos veces.
const RESOLVE_TIMEOUT_MS = 60_000

export const pendingExpensesApi = {
  getPending: (): Promise<PendingExpense[]> =>
    apiClient.get('/pending-expenses'),
  confirm: (id: number, data: ConfirmPendingExpenseDto): Promise<void> =>
    apiClient.post(`/pending-expenses/${id}/confirm`, data, RESOLVE_TIMEOUT_MS),
  discard: (id: number): Promise<void> =>
    apiClient.post(`/pending-expenses/${id}/discard`, {}, RESOLVE_TIMEOUT_MS),
  getEmail: (id: number): Promise<PendingExpenseEmail> =>
    apiClient.get(`/pending-expenses/${id}/email`),
}
