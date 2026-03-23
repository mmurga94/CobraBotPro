import { apiClient } from '@/lib/apiClient'

export type ExpenseCategory = { id: number; name: string; color: string; superCategoryId?: number }
export type CreateExpenseCategoryDto = { name: string; color: string }
export type UpdateExpenseCategoryDto = { id: number; name: string; color: string; superCategoryId?: number | null }

export const expenseCategoriesApi = {
  getCategories: (): Promise<ExpenseCategory[]> =>
    apiClient.get<ExpenseCategory[]>('/expense-categories'),
  createCategory: (data: CreateExpenseCategoryDto): Promise<{ categoryId: number }> =>
    apiClient.post('/expense-categories', data),
  updateCategory: (data: UpdateExpenseCategoryDto): Promise<void> =>
    apiClient.put('/expense-categories', data),
  deleteCategory: (id: number): Promise<void> =>
    apiClient.delete(`/expense-categories/${id}`),
}
