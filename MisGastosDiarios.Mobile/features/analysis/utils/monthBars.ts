import { AnalysisExpense, average, capitalize, change, monthName, monthRange, monthShort, monthlyTotals } from './analytics'
import { money } from './format'

export type MonthBar = {
  label: string
  /** null: el mes es anterior a los primeros registros (no es que no gastó). */
  value: number | null
  /** Contra el mes anterior; null si no hay con qué comparar. */
  change: number | null
  isCurrent?: boolean
  accessibilityLabel: string
}

/** "Septiembre", o "Noviembre 2025" si es de otro año. */
export function monthTitle(monthKey: string, today: string): string {
  const name = capitalize(monthName(monthKey))
  return monthKey.slice(0, 4) === today.slice(0, 4) ? name : `${name} ${monthKey.slice(0, 4)}`
}

/** Selección inicial del gráfico: el último mes completo con datos (si no hay, el mes en curso). */
export function defaultBarIndex(bars: MonthBar[]): number {
  const lastComplete = bars.length - 2
  return lastComplete >= 0 && bars[lastComplete].value != null ? lastComplete : bars.length - 1
}

/**
 * Barras de los `range` meses que terminan en el mes en curso, cada una con su variación contra el mes
 * anterior. Los meses anteriores a `firstMonth` (el primer registro) van sin barra: no es que no gastó.
 */
export function buildMonthBars(items: AnalysisExpense[], today: string, range: number, firstMonth: string, currency: string) {
  const currentMonth = today.slice(0, 7)
  const allMonths = monthRange(currentMonth, range + 1)
  const totals = monthlyTotals(items, allMonths)
  const months = allMonths.slice(1)
  const bars: MonthBar[] = months.map((m, i) => {
    const value = totals[i + 1]
    const hasData = m >= firstMonth
    return {
      label: monthShort(m),
      value: hasData ? value : null,
      change: m !== currentMonth && hasData && allMonths[i] >= firstMonth ? change(value, totals[i]) : null,
      isCurrent: m === currentMonth,
      accessibilityLabel: `${monthTitle(m, today)}: ${money(value, currency)}`,
    }
  })
  const complete = months
    .map((m, i) => ({ month: m, value: totals[i + 1] }))
    .filter(x => x.month !== currentMonth && x.month >= firstMonth)
  return {
    months,
    bars,
    complete,
    average: complete.length > 0 ? average(complete.map(x => x.value)) : null,
  }
}
