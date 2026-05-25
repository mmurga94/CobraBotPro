export type Expense = {
  id: number
  amount: number
  description: string
  date: string
  categoryId?: number
  categoryName?: string
  categoryColor?: string
  categoryIcon?: string
  currency: string
  detail?: string
  localCurrencyAmount?: number
}

export type ExpenseTag = { id: number; name: string; color: string }

export type CreateExpenseDto = {
  amount: number
  description: string
  date: string
  categoryId?: number
  currency: string
  detail?: string
  tagIds?: number[]
}

export type UpdateExpenseDto = {
  amount: number
  description: string
  date: string
  categoryId?: number
  currency: string
  detail?: string
  tagIds?: number[]
}

export type BulkCreateExpenseItem = CreateExpenseDto

export type ExtractedExpenseItem = {
  description: string
  amount: number
  date: string
  currency?: string
  autoCategoryId?: number
  isDuplicate?: boolean
  posibleDuplicateExpense?: PosibleDuplicateExpense
}

export type PosibleDuplicateExpense = {
  description: string
  amount: number
  date: string
  currency?: string
}

export type EditableExpenseRow = {
  id: string
  description: string
  amount: string
  date: string
  currency: string
  categoryId: string
  selected: boolean
  detail: string
  tagIds: number[]
  isDuplicate?: boolean
  isAutoCategory?: boolean
  posibleDuplicateExpense?: PosibleDuplicateExpense
}
