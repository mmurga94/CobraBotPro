import { useMutation, useQueryClient } from '@tanstack/react-query'
import { debtorApi } from '../api/debtorApi'
import type { CreateDebtorDto } from '../types'

export function useCreateDebtor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateDebtorDto) => debtorApi.createDebtor(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debtors'] })
    },
  })
}
