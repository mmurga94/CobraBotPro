import { useQuery } from '@tanstack/react-query'
import { accountsReceivableApi } from '../api/accountsReceivableApi'

export function useAccountsByDebtor(debtorId: number) {
  return useQuery({
    queryKey: ['accounts-receivable', 'debtor', debtorId],
    queryFn: () => accountsReceivableApi.getAccountsByDebtor(debtorId),
    enabled: !!debtorId,
  })
}
