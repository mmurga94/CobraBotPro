import { useQuery } from '@tanstack/react-query'
import { debtorApi } from '../api/debtorApi'

export function useDebtors() {
  return useQuery({
    queryKey: ['debtors'],
    queryFn: debtorApi.getDebtors,
  })
}
