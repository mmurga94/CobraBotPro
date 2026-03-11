import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expenseTagsApi } from '../api/expenseTagsApi'
import type { UpdateExpenseTagDto } from '../types'

export function useUpdateTag() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateExpenseTagDto) => expenseTagsApi.updateTag(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expense-tags'] })
    },
  })
}
