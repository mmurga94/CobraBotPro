import { apiClient } from '@/lib/apiClient'

export type ExpenseCategory = { id: number; name: string; color: string }

export const expenseCategoriesApi = {
  getCategories: (): Promise<ExpenseCategory[]> =>
    apiClient.get<ExpenseCategory[]>('/expense-categories'),
}
