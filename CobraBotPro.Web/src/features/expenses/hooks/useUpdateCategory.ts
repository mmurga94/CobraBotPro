import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expenseCategoriesApi } from '../api/expenseCategoriesApi'
import type { UpdateExpenseCategoryDto } from '../types'

export function useUpdateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateExpenseCategoryDto) => expenseCategoriesApi.updateCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expense-categories'] })
    },
  })
}
