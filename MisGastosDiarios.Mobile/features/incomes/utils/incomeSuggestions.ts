import { Income } from '../types'

export type IncomeSuggestion = { description: string; amount: number }

const MAX_SUGGESTIONS = 6

/**
 * Ingresos del historial para cargar con un toque: primero los que más se repiten (el sueldo de cada
 * mes) y después los más recientes, cada uno con su último monto. Reemplaza a las categorías: el
 * usuario no tiene que clasificar nada, la app aprende de lo que ya registró.
 */
export function buildIncomeSuggestions(incomes: Income[]): IncomeSuggestion[] {
  const groups = new Map<string, { description: string; amount: number; date: string; count: number }>()

  for (const income of incomes) {
    const key = income.description.trim().toLowerCase()
    const group = groups.get(key)
    if (!group) {
      groups.set(key, { description: income.description.trim(), amount: income.amount, date: income.date, count: 1 })
      continue
    }
    group.count += 1
    if (income.date > group.date) {
      group.amount = income.amount
      group.date = income.date
    }
  }

  return [...groups.values()]
    .sort((a, b) => b.count - a.count || b.date.localeCompare(a.date))
    .slice(0, MAX_SUGGESTIONS)
    .map(({ description, amount }) => ({ description, amount }))
}
