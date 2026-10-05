import { apiClient } from '@/lib/apiClient'

export type ExpenseTemplate = { id: number; description: string; categoryId?: number; paymentMethodId?: number }
export type CreateExpenseTemplateDto = { description: string; categoryId?: number; paymentMethodId?: number }

export const expenseTemplatesApi = {
  getTemplates: (): Promise<ExpenseTemplate[]> =>
    apiClient.get<ExpenseTemplate[]>('/expense-templates'),
  createTemplate: (data: CreateExpenseTemplateDto): Promise<void> =>
    apiClient.post('/expense-templates', data),
  deleteTemplate: (id: number): Promise<void> =>
    apiClient.delete(`/expense-templates/${id}`),
}
