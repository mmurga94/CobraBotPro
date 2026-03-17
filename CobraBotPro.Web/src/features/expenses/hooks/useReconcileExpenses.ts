import { useMutation, useQueryClient } from '@tanstack/react-query'
import { expensesApi } from '../api/expensesApi'

export function useReconcileExpenses() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => expensesApi.reconcileExpenses(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  })
}
