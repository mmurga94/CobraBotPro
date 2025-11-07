import { useQuery } from '@tanstack/react-query'
import { paymentsApi } from '../api/paymentsApi'

export function usePaymentsByDebtor(debtorId: number) {
  return useQuery({
    queryKey: ['payments', 'debtor', debtorId],
    queryFn: () => paymentsApi.getPaymentsByDebtor(debtorId),
    enabled: !!debtorId,
  })
}
