export type Expense = {
  id: number
  amount: number
  description: string
  date: string
  categoryId?: number
  categoryName?: string
  categoryColor?: string
  currency: string
  detail?: string
  localCurrencyAmount?: number
}
