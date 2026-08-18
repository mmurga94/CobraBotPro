export type PendingExpense = {
  id: number
  description: string
  amount: number
  date: string
  currency: string
  detail?: string
  isDuplicate: boolean
  source: string
  suggestedCategoryId?: number
  suggestedCategoryName?: string
  suggestedCategoryColor?: string
  suggestedCategoryIcon?: string
}

export type ConfirmPendingExpenseDto = {
  categoryId?: number
  tagIds?: number[]
  amount?: number
  description?: string
  date?: string
  detail?: string
}
