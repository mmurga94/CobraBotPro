import { useQuery } from '@tanstack/react-query'
import { expenseCategoriesApi } from '../api/expenseCategoriesApi'

export function useCategories() {
  return useQuery({
    queryKey: ['expense-categories'],
    queryFn: () => expenseCategoriesApi.getCategories(),
  })
}
