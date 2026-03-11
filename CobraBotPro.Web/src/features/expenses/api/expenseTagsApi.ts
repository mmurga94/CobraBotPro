import { apiClient } from '../../../shared/api/apiClient'
import type { ExpenseTag, CreateExpenseTagDto, UpdateExpenseTagDto } from '../types'

export const expenseTagsApi = {
  getTags: (): Promise<ExpenseTag[]> =>
    apiClient.get<ExpenseTag[]>('/expense-tags'),

  createTag: (data: CreateExpenseTagDto): Promise<{ tagId: number }> =>
    apiClient.post<{ tagId: number }>('/expense-tags', data),

  updateTag: (data: UpdateExpenseTagDto): Promise<void> =>
    apiClient.put<void>('/expense-tags', data),

  deleteTag: (id: number): Promise<void> =>
    apiClient.delete<void>(`/expense-tags/${id}`),
}
