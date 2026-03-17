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
  exchangeRate?: number
  localCurrencyAmount?: number
  tags?: ExpenseTag[]
}

export interface CreateExpenseDto {
  amount: number
  description: string
  date: string
  categoryId?: number
  currency: Currency
  detail?: string
  tagIds?: number[]
}

export interface UpdateExpenseDto {
  amount: number
  description: string
  date: string
  categoryId?: number
  currency: Currency
  detail?: string
  tagIds?: number[]
}

export interface ExpenseCategory {
  id: number
  name: string
  color: string
  superCategoryId?: number
  superCategoryName?: string
  superCategoryColor?: string
}

export interface CreateExpenseCategoryDto {
  name: string
  color: string
}

export interface UpdateExpenseCategoryDto {
  id: number
  name: string
  color: string
  superCategoryId?: number | null
}

export interface ExpenseSuperCategory {
  id: number
  name: string
  color: string
  categories: Pick<ExpenseCategory, 'id' | 'name' | 'color'>[]
}

export interface CreateExpenseSuperCategoryDto {
  name: string
  color: string
}

export interface UpdateExpenseSuperCategoryDto {
  id: number
  name: string
  color: string
}

export interface ExtractedExpense {
  description: string
  amount: number
  date: string
  currency: Currency
  isDuplicate?: boolean
  autoCategoryId?: number
  autoCategoryName?: string
  autoCategoryColor?: string
}

export interface ExpenseTag {
  id: number
  name: string
  color: string
}

export interface CreateExpenseTagDto {
  name: string
  color: string
}

export interface UpdateExpenseTagDto {
  id: number
  name: string
  color: string
}

export interface BulkCreateExpenseItem {
  description: string
  amount: number
  date: string
  categoryId?: number
  currency: Currency
  detail?: string
  tagIds?: number[]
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
  tagIds: number[]
  isDuplicate?: boolean
  isAutoCategory?: boolean
}
