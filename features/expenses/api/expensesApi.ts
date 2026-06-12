import { apiClient } from '@/lib/apiClient'
import { Expense, CreateExpenseDto, UpdateExpenseDto, BulkCreateExpenseItem, ExtractedExpenseItem } from '../types'

export const expensesApi = {
  getExpenses: (startDate?: string, endDate?: string): Promise<Expense[]> => {
    const params = new URLSearchParams()
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)
    const qs = params.toString()
    return apiClient.get(`/expenses${qs ? `?${qs}` : ''}`)
  },
  createExpense: (data: CreateExpenseDto): Promise<{ expenseId: number }> =>
    apiClient.post('/expenses', data),
  bulkCreateExpenses: (items: BulkCreateExpenseItem[]): Promise<void> =>
    apiClient.post('/expenses/bulk', { expenses: items }),
  extractFromImage: (formData: FormData): Promise<ExtractedExpenseItem[]> =>
    apiClient.postForm('/expenses/extract-from-image', formData),
  // Endpoint público para el onboarding (sin sesión). Solo extrae, no persiste.
  extractFromImageDemo: (formData: FormData, currency: string): Promise<ExtractedExpenseItem[]> =>
    apiClient.postFormPublic(`/expenses/extract-from-image-demo?currency=${encodeURIComponent(currency)}`, formData),
  updateExpense: (id: number, data: UpdateExpenseDto): Promise<void> =>
    apiClient.put(`/expenses/${id}`, data),
  deleteExpense: (id: number): Promise<void> =>
    apiClient.delete(`/expenses/${id}`),
}
