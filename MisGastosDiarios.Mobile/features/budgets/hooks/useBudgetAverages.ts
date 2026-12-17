import { useEffect, useState } from 'react'
import { budgetsApi, BudgetAverages } from '../api/budgetsApi'

/** Gasto promedio por mes de cada categoría y super categoría. Se pide al abrir un formulario (`enabled`). */
export function useBudgetAverages(enabled: boolean) {
  const [averages, setAverages] = useState<BudgetAverages | null>(null)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    budgetsApi.getAverages()
      .then(a => { if (!cancelled) setAverages(a) })
      .catch(() => { /* Sin promedio no se sugiere nada. */ })
    return () => { cancelled = true }
  }, [enabled])

  return averages
}

/** Promedio de una categoría o de la suma de varias (fondo compartido). Null si no hay meses para promediar. */
export function averageOf(averages: BudgetAverages | null, categoryIds: number[]): number | null {
  if (!averages || averages.months === 0 || categoryIds.length === 0) return null
  return categoryIds.reduce(
    (sum, id) => sum + (averages.categories.find(c => c.categoryId === id)?.average ?? 0),
    0,
  )
}

export function superAverageOf(averages: BudgetAverages | null, superCategoryId: number): number | null {
  if (!averages || averages.months === 0) return null
  return averages.superCategories.find(s => s.superCategoryId === superCategoryId)?.average ?? 0
}
