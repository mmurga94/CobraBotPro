import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expenseTagsApi } from '../api/expenseTagsApi'

export function useDeleteTag() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => expenseTagsApi.deleteTag(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expense-tags'] })
    },
  })
}
