import { apiClient } from '@/lib/apiClient'
import { CategoryAnalysis, ExpenseAnalysis, SpendingComparison } from '../types'

export const analysisApi = {
  getAnalysis: (): Promise<ExpenseAnalysis> =>
    apiClient.get('/expense-analysis'),
  getComparison: (period: 'Month' | 'Week', startDate: string, endDate: string): Promise<SpendingComparison> =>
    apiClient.get(`/expense-analysis/comparison?period=${period}&startDate=${startDate}&endDate=${endDate}`),
  getCategory: (key: string): Promise<CategoryAnalysis> =>
    apiClient.get(`/expense-analysis/category?key=${encodeURIComponent(key)}`),
}
