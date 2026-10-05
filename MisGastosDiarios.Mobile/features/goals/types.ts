/** Meta de ahorro (carro, depa, viaje…). Montos siempre en moneda local, como los ingresos. */
export type SavingsGoal = {
  id: number
  name: string
  targetAmount: number
  savedAmount: number
  /** ISO; null si no tiene fecha objetivo. */
  targetDate: string | null
}

export type SaveSavingsGoalDto = {
  name: string
  targetAmount: number
  savedAmount: number
  targetDate: string | null
}
