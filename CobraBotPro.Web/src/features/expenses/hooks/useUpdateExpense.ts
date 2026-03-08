import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expensesApi } from '../api/expensesApi'
import type { UpdateExpenseDto } from '../types'

export function useUpdateExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateExpenseDto }) =>
      expensesApi.updateExpense(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  })
}
