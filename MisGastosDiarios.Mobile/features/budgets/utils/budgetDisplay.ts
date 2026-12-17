import { Budget } from '../api/budgetsApi'

/** Lo mismo que usa el backend para un fondo compartido sin color ni ícono propios. */
export const POOL_COLOR = '#a78bfa'
export const POOL_ICON = 'layers-outline'

export function budgetName(b: Budget): string {
  if (b.isPool) return b.name ?? 'Fondo compartido'
  return b.categoryName ?? b.superCategoryName ?? ''
}

export function budgetIcon(b: Budget): string {
  if (b.isPool) return b.icon ?? POOL_ICON
  return b.categoryIcon ?? b.superCategoryIcon ?? 'pricetag'
}

export function budgetColor(b: Budget): string {
  if (b.isPool) return b.color ?? POOL_COLOR
  return b.categoryColor ?? b.superCategoryColor ?? '#6366f1'
}

/** Un tope semanal razonable para un monto mensual: el mes repartido en sus semanas. */
export function suggestedWeekly(monthly: number): number {
  return Math.round((monthly * 12) / 52)
}
