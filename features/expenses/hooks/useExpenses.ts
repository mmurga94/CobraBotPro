import { useState, useEffect, useCallback } from 'react'
import { expensesApi } from '../api/expensesApi'
import { Expense } from '../types'

export function useExpenses(startDate?: string, endDate?: string) {
  const [data, setData] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setIsLoading(true)
    setError(null)
    expensesApi.getExpenses(startDate, endDate)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setIsLoading(false))
  }, [startDate, endDate, tick])

  const refetch = useCallback(() => setTick(t => t + 1), [])

  return { data, isLoading, error, refetch }
}
