import { useQuery } from '@tanstack/react-query'
import { expenseSuperCategoriesApi } from '../api/expenseSuperCategoriesApi'

export function useExpenseSuperCategories() {
  return useQuery({
    queryKey: ['expense-super-categories'],
    queryFn: () => expenseSuperCategoriesApi.getSuperCategories(),
  })
}
