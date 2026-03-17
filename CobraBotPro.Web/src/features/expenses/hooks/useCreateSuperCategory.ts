import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expenseSuperCategoriesApi } from '../api/expenseSuperCategoriesApi'
import type { CreateExpenseSuperCategoryDto } from '../types'

export function useCreateSuperCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateExpenseSuperCategoryDto) => expenseSuperCategoriesApi.createSuperCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expense-super-categories'] })
    },
  })
}
