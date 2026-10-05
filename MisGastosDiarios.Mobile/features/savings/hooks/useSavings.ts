import { useCallback, useEffect, useState } from 'react'
import { subscribeExpensesChanged } from '@/features/expenses/expensesStore'
import { subscribeIncomesChanged } from '@/features/incomes/incomesStore'
import { savingsApi } from '../api/savingsApi'
import { Savings } from '../types'

/** El ahorro total depende de los ingresos y gastos: se recalcula cuando cambian. */
export function useSavings() {
  const [data, setData] = useState<Savings | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    savingsApi.getSavings()
      .then(d => { if (!cancelled) setData(d) })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [tick])

  const refetch = useCallback(() => setTick(t => t + 1), [])

  useEffect(() => subscribeExpensesChanged(refetch), [refetch])
  useEffect(() => subscribeIncomesChanged(refetch), [refetch])

  return { data, isLoading, error, refetch }
}
