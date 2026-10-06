import { useCallback, useEffect, useState } from 'react'
import { subscribeExpensesChanged } from '@/features/expenses/expensesStore'
import { analysisApi } from '../api/analysisApi'
import { CategoryAnalysis, SpendingComparison } from '../types'

/**
 * Pide al backend algo que depende de parámetros (la comparación de un período, el detalle de una
 * categoría) y lo vuelve a pedir si cambian o si cambian los gastos. `key` null: no pide nada.
 */
function useAnalysisRequest<T>(key: string | null, fetcher: () => Promise<T>) {
  // La respuesta recuerda de qué pedido es: al pasar a otro período u otra categoría, la anterior no
  // se muestra ni un instante (al revalidar el mismo, sí se mantiene mientras llega la nueva).
  const [result, setResult] = useState<{ key: string; data: T } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setError(null)
    if (!key) {
      setIsLoading(false)
      return
    }
    let cancelled = false
    setIsLoading(true)
    fetcher()
      .then(data => { if (!cancelled) setResult({ key, data }) })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : String(e)) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
    // `key` resume los parámetros de `fetcher`, que cambia de identidad en cada render.
  }, [key, tick])

  const refetch = useCallback(() => setTick(t => t + 1), [])
  useEffect(() => subscribeExpensesChanged(refetch), [refetch])

  return { data: result && result.key === key ? result.data : null, isLoading, error, refetch }
}

/** El mes o la semana del Resumen contra el anterior. Sin datos para un día suelto o un período a medida. */
export function useSpendingComparison(period: string, startDate: string, endDate: string) {
  const kind = period === 'month' ? 'Month' : period === 'week' ? 'Week' : null
  return useAnalysisRequest<SpendingComparison>(
    kind && startDate && endDate ? `${kind}:${startDate}:${endDate}` : null,
    () => analysisApi.getComparison(kind!, startDate, endDate),
  )
}

/** Detalle de 'cat:<id>', 'super:<id>' o 'none'. */
export function useCategoryAnalysis(categoryKey: string) {
  return useAnalysisRequest<CategoryAnalysis>(categoryKey || null, () => analysisApi.getCategory(categoryKey))
}
