import { useCallback, useEffect, useState } from 'react'
import { dismissResolvedPendingNotifications } from '@/features/notifications/pendingActions'
import { pendingExpensesApi } from '../api/pendingExpensesApi'
import { subscribePendingChanged } from '../pendingStore'
import { withoutResolved } from '../resolvePending'

/** Cuántos consumos detectados esperan revisión. Alimenta el badge y el banner de Gastos. */
export function usePendingCount() {
  const [count, setCount] = useState(0)

  const refetch = useCallback(() => {
    pendingExpensesApi.getPending()
      .then(d => {
        const pending = withoutResolved(d)
        setCount(pending.length)
        // Al abrir la app (y en cada cambio) se limpian las notificaciones de consumos ya resueltos.
        void dismissResolvedPendingNotifications(pending.map(p => p.id))
      })
      .catch(() => {})
  }, [])

  useEffect(() => { refetch() }, [refetch])
  useEffect(() => subscribePendingChanged(refetch), [refetch])

  return { count, refetch }
}
