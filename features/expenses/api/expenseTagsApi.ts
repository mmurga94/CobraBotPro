import { apiClient } from '@/lib/apiClient'
import { ExpenseTag } from '../types'

export const expenseTagsApi = {
  getTags: (): Promise<ExpenseTag[]> => apiClient.get<ExpenseTag[]>('/expense-tags'),
}
