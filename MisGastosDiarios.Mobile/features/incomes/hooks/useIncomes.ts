import { useCallback, useEffect, useState } from 'react'
import { incomesApi } from '../api/incomesApi'
import { subscribeIncomesChanged } from '../incomesStore'
import { Income } from '../types'

export function useIncomes(startDate?: string, endDate?: string) {
  const [data, setData] = useState<Income[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    incomesApi.getIncomes(startDate, endDate)
      .then(d => { if (!cancelled) setData(d) })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [startDate, endDate, tick])

  const refetch = useCallback(() => setTick(t => t + 1), [])

  useEffect(() => subscribeIncomesChanged(refetch), [refetch])

  return { data, isLoading, error, refetch }
}
