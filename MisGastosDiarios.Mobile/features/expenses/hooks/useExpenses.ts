import { useState, useEffect, useCallback } from 'react'
import { expensesApi } from '../api/expensesApi'
import { subscribeExpensesChanged } from '../expensesStore'
import { Expense } from '../types'

export function useExpenses(startDate?: string, endDate?: string) {
  const [data, setData] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    expensesApi.getExpenses(startDate, endDate)
      .then(d => { if (!cancelled) setData(d) })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [startDate, endDate, tick])

  const refetch = useCallback(() => setTick(t => t + 1), [])

  // Refetch cuando se crea/edita/borra un gasto desde cualquier parte (p. ej. modal de Agregar).
  useEffect(() => subscribeExpensesChanged(refetch), [refetch])

  return { data, isLoading, error, refetch }
}
