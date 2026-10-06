import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { formatMoney } from '@/features/goals/utils'

export function money(amount: number, currency: string): string {
  return `${amount < 0 ? '-' : ''}${currencySymbol(currency)}${formatMoney(Math.abs(amount))}`
}

/** Monto corto para ejes y etiquetas de gráficos: S/2.5k, S/840. */
export function compactMoney(amount: number, currency: string): string {
  const symbol = currencySymbol(currency)
  if (amount >= 10000) return `${symbol}${Math.round(amount / 1000)}k`
  if (amount >= 1000) return `${symbol}${(amount / 1000).toFixed(1)}k`
  return `${symbol}${Math.round(amount)}`
}

export function percent(change: number): string {
  return `${Math.round(Math.abs(change) * 100)}%`
}

/** '#a3e635' + alfa en hex ('55') → '#a3e63555'. Los colores de categoría vienen como #rrggbb. */
export function withAlpha(color: string, alpha: string): string {
  return /^#[0-9a-f]{6}$/i.test(color) ? color + alpha : color
}
