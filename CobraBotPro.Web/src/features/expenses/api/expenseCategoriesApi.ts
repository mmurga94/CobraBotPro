import { apiClient } from '../../../shared/api/apiClient'
import type { ExpenseCategory, CreateExpenseCategoryDto, UpdateExpenseCategoryDto } from '../types'

export const expenseCategoriesApi = {
  getCategories: (): Promise<ExpenseCategory[]> =>
    apiClient.get<ExpenseCategory[]>('/expense-categories'),

  createCategory: (data: CreateExpenseCategoryDto): Promise<{ categoryId: number }> =>
    apiClient.post<{ categoryId: number }>('/expense-categories', data),

  updateCategory: (data: UpdateExpenseCategoryDto): Promise<void> =>
    apiClient.put<void>('/expense-categories', data),

  deleteCategory: (id: number): Promise<void> =>
    apiClient.delete<void>(`/expense-categories/${id}`),
}
