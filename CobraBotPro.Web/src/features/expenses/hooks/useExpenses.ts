import { useQuery } from '@tanstack/react-query'
import { expensesApi } from '../api/expensesApi'

export function useExpenses(startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: ['expenses', startDate, endDate],
    queryFn: () => expensesApi.getExpenses(startDate, endDate),
  })
}
