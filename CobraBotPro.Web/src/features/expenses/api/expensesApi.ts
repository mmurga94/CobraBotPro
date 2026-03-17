import { apiClient } from '../../../shared/api/apiClient'
import type { BulkCreateExpenseItem, Expense, CreateExpenseDto, UpdateExpenseDto, ExtractedExpense } from '../types'

export const expensesApi = {
  getExpenses: (startDate?: string, endDate?: string): Promise<Expense[]> => {
    const params = new URLSearchParams()
    if (startDate) params.set('startDate', startDate)
    if (endDate) params.set('endDate', endDate)
    const qs = params.toString()
    return apiClient.get<Expense[]>(qs ? `/expenses?${qs}` : '/expenses')
  },

  createExpense: (data: CreateExpenseDto): Promise<{ expenseId: number }> =>
    apiClient.post<{ expenseId: number }>('/expenses', data),

  updateExpense: (id: number, data: UpdateExpenseDto): Promise<void> =>
    apiClient.put<void>(`/expenses/${id}`, data),

  deleteExpense: (id: number): Promise<void> =>
    apiClient.delete<void>(`/expenses/${id}`),

  extractFromImage: (formData: FormData): Promise<ExtractedExpense[]> =>
    apiClient.post<ExtractedExpense[]>('/expenses/extract-from-image', formData),

  bulkCreate: (expenses: BulkCreateExpenseItem[]): Promise<void> =>
    apiClient.post<void>('/expenses/bulk', { expenses }),

  reconcileExpenses: (): Promise<{ reconciledCount: number }> =>
    apiClient.post<{ reconciledCount: number }>('/expenses/reconcile'),
}
