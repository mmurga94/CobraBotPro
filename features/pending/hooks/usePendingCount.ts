import { useCallback, useEffect, useState } from 'react'
import { pendingExpensesApi } from '../api/pendingExpensesApi'
import { subscribePendingChanged } from '../pendingStore'

/** Cuántos consumos detectados esperan revisión. Alimenta el badge y el banner de Gastos. */
export function usePendingCount() {
  const [count, setCount] = useState(0)

  const refetch = useCallback(() => {
    pendingExpensesApi.getPending()
      .then(d => setCount(d.length))
      .catch(() => {})
  }, [])

  useEffect(() => { refetch() }, [refetch])
  useEffect(() => subscribePendingChanged(refetch), [refetch])

  return { count, refetch }
}
