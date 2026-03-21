import { apiClient } from '@/lib/apiClient'

export type ExpenseSuperCategory = {
  id: number
  name: string
  color: string
  categories: { id: number; name: string; color: string }[]
}

export const expenseSuperCategoriesApi = {
  getSuperCategories: (): Promise<ExpenseSuperCategory[]> =>
    apiClient.get<ExpenseSuperCategory[]>('/expense-super-categories'),
}
