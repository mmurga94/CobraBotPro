import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expenseSuperCategoriesApi } from '../api/expenseSuperCategoriesApi'
import type { UpdateExpenseSuperCategoryDto } from '../types'

export function useUpdateSuperCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateExpenseSuperCategoryDto) => expenseSuperCategoriesApi.updateSuperCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expense-super-categories'] })
    },
  })
}
