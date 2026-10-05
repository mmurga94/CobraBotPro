import { PosibleDuplicateExpense } from '@/features/expenses/types'

export type PendingExpense = {
  id: number
  description: string
  amount: number
  date: string
  currency: string
  detail?: string
  isDuplicate: boolean
  posibleDuplicateExpense?: PosibleDuplicateExpense
  source: string
  suggestedCategoryId?: number
  suggestedCategoryName?: string
  suggestedCategoryColor?: string
  suggestedCategoryIcon?: string
  /** La tarjeta o billetera que dice el correo. */
  paymentMethodId?: number
}

export type ConfirmPendingExpenseDto = {
  categoryId?: number
  tagIds?: number[]
  amount?: number
  description?: string
  date?: string
  detail?: string
  /** Sin definir: queda el que vino en el correo. 0: el usuario lo quitó. */
  paymentMethodId?: number
}
