import { useQuery } from '@tanstack/react-query'
import { debtorApi } from '../api/debtorApi'

export function useDebtors(dueDate?: string) {
  return useQuery({
    queryKey: ['debtors', dueDate],
    queryFn: () => debtorApi.getDebtors(dueDate),
  })
}
