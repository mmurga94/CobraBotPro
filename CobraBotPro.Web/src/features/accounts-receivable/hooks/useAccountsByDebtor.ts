import { useQuery } from '@tanstack/react-query'
import { accountsReceivableApi } from '../api/accountsReceivableApi'

export function useAccountsByDebtor(debtorId: number, dueDate?: string, paid?: boolean) {
  return useQuery({
    queryKey: ['accounts-receivable', 'debtor', debtorId, dueDate, paid],
    queryFn: () => accountsReceivableApi.getAccountsByDebtor(debtorId, dueDate, paid),
    enabled: !!debtorId,
  })
}
