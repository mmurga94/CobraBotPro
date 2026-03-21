import { apiClient } from '@/lib/apiClient'
import { Expense } from '../types'

export const expensesApi = {
  getExpenses: (startDate?: string, endDate?: string): Promise<Expense[]> => {
    const params = new URLSearchParams()
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)
    const qs = params.toString()
    return apiClient.get(`/expenses${qs ? `?${qs}` : ''}`)
  },
}
