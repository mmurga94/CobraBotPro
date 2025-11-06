import { useQuery } from '@tanstack/react-query'
import { accountsReceivableApi } from '../api/accountsReceivableApi'

export function useAccountsReceivable(dueDate?: string, paid?: boolean, debtorIds?: number[]) {
  return useQuery({
    queryKey: ['accounts-receivable', dueDate, paid, debtorIds],
    queryFn: () => accountsReceivableApi.getAccountsReceivable(dueDate, paid, debtorIds),
  })
}
