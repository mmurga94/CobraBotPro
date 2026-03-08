import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expensesApi } from '../api/expensesApi'
import type { BulkCreateExpenseItem } from '../types'

export function useBulkCreateExpenses() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (expenses: BulkCreateExpenseItem[]) => expensesApi.bulkCreate(expenses),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  })
}
