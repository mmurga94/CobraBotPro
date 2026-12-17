import { useState, useEffect, useCallback } from 'react'
import { budgetsApi, BudgetTransfer } from '../api/budgetsApi'

/** Lo que se movió entre partidas en el mes (`month`: cualquier día del mes). */
export function useBudgetTransfers(month: string) {
  const [transfers, setTransfers] = useState<BudgetTransfer[]>([])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    budgetsApi.getTransfers(month)
      .then(t => { if (!cancelled) setTransfers(t) })
      .catch(() => { if (!cancelled) setTransfers([]) })
    return () => { cancelled = true }
  }, [month, tick])

  const refetch = useCallback(() => setTick(t => t + 1), [])

  return { transfers, refetch }
}
