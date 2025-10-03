import { useQuery } from '@tanstack/react-query'
import { accountsReceivableApi } from '../api/accountsReceivableApi'

export function useAccountsReceivable() {
  return useQuery({
    queryKey: ['accounts-receivable'],
    queryFn: accountsReceivableApi.getAccountsReceivable,
  })
}
