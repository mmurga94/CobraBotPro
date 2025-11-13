import { useMutation, useQueryClient } from '@tanstack/react-query'
import { accountsReceivableApi } from '../api/accountsReceivableApi'
import type { CreateAccountsReceivableDto } from '../types'

export function useCreateAccountsReceivable() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateAccountsReceivableDto) =>
      accountsReceivableApi.createAccountsReceivable(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts-receivable'] })
    },
  })
}
