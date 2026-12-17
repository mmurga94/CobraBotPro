import { useState, useEffect, useCallback } from 'react'
import { subscribeExpensesChanged } from '@/features/expenses/expensesStore'
import { budgetsApi, BudgetStatus } from '../api/budgetsApi'

/**
 * Cómo va cada presupuesto hoy (lo que queda de la semana y del mes). Se recalcula cuando cambian los
 * gastos. Si falla (sin red, o un backend sin este endpoint) queda en null y no se muestra.
 */
export function useBudgetStatus() {
  const [status, setStatus] = useState<BudgetStatus | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    budgetsApi.getStatus()
      .then(s => { if (!cancelled) setStatus(s) })
      .catch(() => { if (!cancelled) setStatus(null) })
    return () => { cancelled = true }
  }, [tick])

  const refetch = useCallback(() => setTick(t => t + 1), [])

  useEffect(() => subscribeExpensesChanged(refetch), [refetch])

  return { status, refetch }
}
