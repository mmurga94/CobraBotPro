import { useMutation, useQueryClient } from '@tanstack/react-query'
import { accountsReceivableApi } from '../api/accountsReceivableApi'
import type { UpdateAccountsReceivableDto } from '../types'

export function useUpdateAccountsReceivable() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateAccountsReceivableDto) =>
      accountsReceivableApi.updateAccountsReceivable(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts-receivable'] })
      queryClient.invalidateQueries({ queryKey: ['accounts-by-debtor'] })
    },
  })
}
