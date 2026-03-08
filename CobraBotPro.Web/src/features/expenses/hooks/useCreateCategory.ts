import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expenseCategoriesApi } from '../api/expenseCategoriesApi'
import type { CreateExpenseCategoryDto } from '../types'

export function useCreateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateExpenseCategoryDto) => expenseCategoriesApi.createCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expense-categories'] })
    },
  })
}
