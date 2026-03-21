import { useState, useEffect } from 'react'
import { expensesApi } from '../api/expensesApi'
import { Expense } from '../types'

export function useExpenses(startDate?: string, endDate?: string) {
  const [data, setData] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setIsLoading(true)
    setError(null)
    expensesApi.getExpenses(startDate, endDate)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setIsLoading(false))
  }, [startDate, endDate])

  return { data, isLoading, error }
}
