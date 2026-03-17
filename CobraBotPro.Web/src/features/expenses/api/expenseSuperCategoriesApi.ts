import { apiClient } from '../../../shared/api/apiClient'
import type { ExpenseSuperCategory, CreateExpenseSuperCategoryDto, UpdateExpenseSuperCategoryDto } from '../types'

export const expenseSuperCategoriesApi = {
  getSuperCategories: (): Promise<ExpenseSuperCategory[]> =>
    apiClient.get<ExpenseSuperCategory[]>('/expense-super-categories'),

  createSuperCategory: (data: CreateExpenseSuperCategoryDto): Promise<{ superCategoryId: number }> =>
    apiClient.post<{ superCategoryId: number }>('/expense-super-categories', data),

  updateSuperCategory: (data: UpdateExpenseSuperCategoryDto): Promise<void> =>
    apiClient.put<void>('/expense-super-categories', data),

  deleteSuperCategory: (id: number): Promise<void> =>
    apiClient.delete<void>(`/expense-super-categories/${id}`),
}
