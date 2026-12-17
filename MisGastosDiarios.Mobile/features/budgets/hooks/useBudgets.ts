import { useState, useEffect, useCallback } from 'react'
import { budgetsApi, Budget } from '../api/budgetsApi'

/** `month`: cualquier día del mes; los montos vienen con lo que se movió ese mes. */
export function useBudgets(month?: string) {
  const [data, setData] = useState<Budget[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    budgetsApi.getBudgets(month)
      .then(d => { if (!cancelled) setData(d) })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [month, tick])

  const refetch = useCallback(() => setTick(t => t + 1), [])

  return { budgets: data, isLoading, error, refetch }
}
