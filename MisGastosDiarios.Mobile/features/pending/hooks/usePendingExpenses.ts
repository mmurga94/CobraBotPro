import { useCallback, useEffect, useState } from 'react'
import { pendingExpensesApi } from '../api/pendingExpensesApi'
import { subscribePendingChanged } from '../pendingStore'
import { withoutResolved } from '../resolvePending'
import { PendingExpense } from '../types'

export function usePendingExpenses() {
  const [data, setData] = useState<PendingExpense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    pendingExpensesApi.getPending()
      .then(d => { if (!cancelled) setData(withoutResolved(d)) })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [tick])

  const refetch = useCallback(() => setTick(t => t + 1), [])

  useEffect(() => subscribePendingChanged(refetch), [refetch])

  return { data, isLoading, error, refetch }
}
