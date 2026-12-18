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
  paymentMethodId?: number
  paymentMethodName?: string
  paymentMethodType?: PaymentMethodType
}

export type ExpenseTag = { id: number; name: string; color: string }

export type PaymentMethodType = 'Cash' | 'CreditCard' | 'DebitCard' | 'Card' | 'Account' | 'Wallet'

export type PaymentMethod = { id: number; name: string; type: PaymentMethodType }

export type CreateExpenseDto = {
  amount: number
  description: string
  date: string
  categoryId?: number
  currency: string
  detail?: string
  tagIds?: number[]
  paymentMethodId?: number
}

export type UpdateExpenseDto = {
  amount: number
  description: string
  date: string
  categoryId?: number
  currency: string
  detail?: string
  tagIds?: number[]
  paymentMethodId?: number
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
  paymentMethodId?: string // '' o sin definir si ninguno
  isDuplicate?: boolean
  isAutoCategory?: boolean
  posibleDuplicateExpense?: PosibleDuplicateExpense
  /** 'HH:mm' de la operación, solo para mostrar (los consumos del correo que la dicen). */
  time?: string
  /** El consumo del correo tiene guardado su correo: la card muestra "Ver correo". */
  hasEmail?: boolean
}
