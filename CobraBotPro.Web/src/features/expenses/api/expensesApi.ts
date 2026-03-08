import { apiClient } from '../../../shared/api/apiClient'
import type { BulkCreateExpenseItem, Expense, CreateExpenseDto, ExtractedExpense } from '../types'

export const expensesApi = {
  getExpenses: (): Promise<Expense[]> =>
    apiClient.get<Expense[]>('/expenses'),

  createExpense: (data: CreateExpenseDto): Promise<{ expenseId: number }> =>
    apiClient.post<{ expenseId: number }>('/expenses', data),

  deleteExpense: (id: number): Promise<void> =>
    apiClient.delete<void>(`/expenses/${id}`),

  extractFromImage: (formData: FormData): Promise<ExtractedExpense[]> =>
    apiClient.post<ExtractedExpense[]>('/expenses/extract-from-image', formData),

  bulkCreate: (expenses: BulkCreateExpenseItem[]): Promise<void> =>
    apiClient.post<void>('/expenses/bulk', { expenses }),
}
