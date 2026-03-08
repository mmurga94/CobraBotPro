import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expensesApi } from '../api/expensesApi'
import type { CreateExpenseDto } from '../types'

export function useCreateExpense() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateExpenseDto) => expensesApi.createExpense(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
    },
  })
}
