export type Currency = string

export { currencySymbol } from '../../settings/types'

export interface Expense {
  id: number
  amount: number
  description: string
  date: string
  categoryId?: number
  categoryName?: string
  categoryColor?: string
  currency: Currency
  detail?: string
}

export interface CreateExpenseDto {
  amount: number
  description: string
  date: string
  categoryId?: number
  currency: Currency
  detail?: string
}

export interface UpdateExpenseDto {
  amount: number
  description: string
  date: string
  categoryId?: number
  currency: Currency
  detail?: string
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
  currency: Currency
}

export interface BulkCreateExpenseItem {
  description: string
  amount: number
  date: string
  categoryId?: number
  currency: Currency
  detail?: string
}

export interface EditableExpenseRow {
  id: string
  description: string
  amount: string
  date: string
  categoryId: string
  currency: Currency
  selected: boolean
  detail: string
}
