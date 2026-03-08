import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expenseCategoriesApi } from '../api/expenseCategoriesApi'

export function useDeleteCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => expenseCategoriesApi.deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expense-categories'] })
    },
  })
}
