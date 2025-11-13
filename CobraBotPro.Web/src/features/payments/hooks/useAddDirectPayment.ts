import { useMutation, useQueryClient } from '@tanstack/react-query'
import { paymentsApi } from '../api/paymentsApi'
import type { AddDirectPaymentDto } from '../types'

export function useAddDirectPayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: AddDirectPaymentDto) => paymentsApi.addDirectPayment(data),
    onSuccess: (_, variables) => {
      // Invalidate accounts receivable queries to update balances
      queryClient.invalidateQueries({
        queryKey: ['accounts', 'debtor', variables.debtorId]
      })
      // Invalidate payments queries to show new payment
      queryClient.invalidateQueries({
        queryKey: ['payments', 'debtor', variables.debtorId]
      })
      // Also invalidate general accounts queries if they exist
      queryClient.invalidateQueries({
        queryKey: ['accounts-receivable']
      })
    },
  })
}
