import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expenseSuperCategoriesApi } from '../api/expenseSuperCategoriesApi'

export function useDeleteSuperCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => expenseSuperCategoriesApi.deleteSuperCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expense-super-categories'] })
      queryClient.invalidateQueries({ queryKey: ['expense-categories'] })
    },
  })
}
