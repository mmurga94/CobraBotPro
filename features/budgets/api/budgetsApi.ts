import { apiClient } from '@/lib/apiClient'

export type Budget = {
  id: number
  amount: number
  categoryId: number | null
  categoryName: string | null
  categoryColor: string | null
  categoryIcon: string | null
  superCategoryId: number | null
  superCategoryName: string | null
  superCategoryColor: string | null
  superCategoryIcon: string | null
}
export type CreateBudgetDto = { categoryId?: number | null; superCategoryId?: number | null; amount: number }
export type UpdateBudgetDto = { id: number; amount: number }

export const budgetsApi = {
  getBudgets: (): Promise<Budget[]> =>
    apiClient.get<Budget[]>('/budgets'),
  createBudget: (data: CreateBudgetDto): Promise<{ budgetId: number }> =>
    apiClient.post('/budgets', data),
  updateBudget: (data: UpdateBudgetDto): Promise<void> =>
    apiClient.put('/budgets', data),
  deleteBudget: (id: number): Promise<void> =>
    apiClient.delete(`/budgets/${id}`),
}
