export type SavingsMonth = {
  /** yyyy-MM */
  month: string
  incomes: number
  expenses: number
  net: number
}

/**
 * Ahorro total: el ahorro inicial más los ingresos y menos los gastos desde la fecha de inicio (incluida).
 * Si el usuario todavía no puso su ahorro inicial, isConfigured es false.
 */
export type Savings = {
  isConfigured: boolean
  initialAmount: number | null
  startDate: string | null
  incomes: number
  expenses: number
  total: number
  /** Gastos en otra moneda sin tipo de cambio: no se restaron. */
  excludedExpenses: number
  /** Del mes en curso hacia atrás. */
  months: SavingsMonth[]
}
