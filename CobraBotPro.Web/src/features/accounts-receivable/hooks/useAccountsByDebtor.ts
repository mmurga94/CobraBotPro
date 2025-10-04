import { useQuery } from '@tanstack/react-query'
import { accountsReceivableApi } from '../api/accountsReceivableApi'

export function useAccountsByDebtor(debtorId: number, dueDate?: string) {
  return useQuery({
    queryKey: ['accounts-receivable', 'debtor', debtorId, dueDate],
    queryFn: () => accountsReceivableApi.getAccountsByDebtor(debtorId, dueDate),
    enabled: !!debtorId,
  })
}
