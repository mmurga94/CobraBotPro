import { apiClient } from '@/lib/apiClient'

export type ExpenseSuperCategory = {
  id: number
  name: string
  color: string
  icon: string
  categories: { id: number; name: string; color: string; icon: string }[]
}

export type CreateExpenseSuperCategoryDto = { name: string; availableIcons: string[] }
export type UpdateExpenseSuperCategoryDto = {
  id: number
  name: string
  color?: string
  icon?: string
  useAi?: boolean
  availableIcons?: string[]
}

export const expenseSuperCategoriesApi = {
  getSuperCategories: (): Promise<ExpenseSuperCategory[]> =>
    apiClient.get<ExpenseSuperCategory[]>('/expense-super-categories'),
  createSuperCategory: (data: CreateExpenseSuperCategoryDto): Promise<{ superCategoryId: number }> =>
    apiClient.post('/expense-super-categories', data),
  updateSuperCategory: (data: UpdateExpenseSuperCategoryDto): Promise<void> =>
    apiClient.put('/expense-super-categories', data),
  deleteSuperCategory: (id: number): Promise<void> =>
    apiClient.delete(`/expense-super-categories/${id}`),
}
