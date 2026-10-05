import { SavingsGoal } from './types'

/**
 * Cuánto ahorrar por mes para llegar a la fecha, contando el mes en curso (la misma cuenta que ve el
 * analista). null si no tiene fecha o ya está cumplida.
 */
export function monthlyNeeded(goal: SavingsGoal, today = new Date()): number | null {
  const remaining = goal.targetAmount - goal.savedAmount
  if (!goal.targetDate || remaining <= 0) return null
  const target = new Date(goal.targetDate)
  const months = Math.max(
    (target.getFullYear() - today.getFullYear()) * 12 + target.getMonth() - today.getMonth() + 1, 1)
  return remaining / months
}

export function formatMoney(amount: number): string {
  return amount.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
