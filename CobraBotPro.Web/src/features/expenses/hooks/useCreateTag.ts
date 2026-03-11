import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expenseTagsApi } from '../api/expenseTagsApi'
import type { CreateExpenseTagDto } from '../types'

export function useCreateTag() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateExpenseTagDto) => expenseTagsApi.createTag(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expense-tags'] })
    },
  })
}
