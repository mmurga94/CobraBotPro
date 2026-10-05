export type Income = {
  id: number
  description: string
  amount: number
  date: string
}

/** Los ingresos van siempre en moneda local (se comparan directo con los gastos). */
export type SaveIncomeDto = {
  description: string
  amount: number
  date: string
}
