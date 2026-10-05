import { apiClient } from '@/lib/apiClient'
import { Income, SaveIncomeDto } from '../types'

export const incomesApi = {
  getIncomes: (startDate?: string, endDate?: string): Promise<Income[]> => {
    const params = new URLSearchParams()
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)
    const qs = params.toString()
    return apiClient.get(`/incomes${qs ? `?${qs}` : ''}`)
  },
  createIncome: (data: SaveIncomeDto): Promise<void> =>
    apiClient.post('/incomes', data),
  updateIncome: (id: number, data: SaveIncomeDto): Promise<void> =>
    apiClient.put(`/incomes/${id}`, data),
  deleteIncome: (id: number): Promise<void> =>
    apiClient.delete(`/incomes/${id}`),
}
