export interface Expense {
  id: number
  amount: number
  description: string
  date: string
  categoryId?: number
  categoryName?: string
  categoryColor?: string
}

export interface CreateExpenseDto {
  amount: number
  description: string
  date: string
  categoryId?: number
}

export interface UpdateExpenseDto {
  amount: number
  description: string
  date: string
  categoryId?: number
}

export interface ExpenseCategory {
  id: number
  name: string
  color: string
}

export interface CreateExpenseCategoryDto {
  name: string
  color: string
}

export interface UpdateExpenseCategoryDto {
  id: number
  name: string
  color: string
}

export interface ExtractedExpense {
  description: string
  amount: number
  date: string
}

export interface BulkCreateExpenseItem {
  description: string
  amount: number
  date: string
  categoryId?: number
}

export interface EditableExpenseRow {
  id: string
  description: string
  amount: string
  date: string
  categoryId: string
  selected: boolean
}
