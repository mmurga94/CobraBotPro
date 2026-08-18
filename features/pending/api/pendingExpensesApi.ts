import { apiClient } from '@/lib/apiClient'
import { ConfirmPendingExpenseDto, PendingExpense } from '../types'

export const pendingExpensesApi = {
  getPending: (): Promise<PendingExpense[]> =>
    apiClient.get('/pending-expenses'),
  confirm: (id: number, data: ConfirmPendingExpenseDto): Promise<void> =>
    apiClient.post(`/pending-expenses/${id}/confirm`, data),
  discard: (id: number): Promise<void> =>
    apiClient.post(`/pending-expenses/${id}/discard`, {}),
}
