import { useMutation, useQueryClient } from '@tanstack/react-query'
import { debtorApi } from '../api/debtorApi'

export function useUpdateDebtor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, name, phone }: { id: number; name: string; phone?: string }) =>
      debtorApi.updateDebtor(id, name, phone),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debtors'] })
    },
  })
}
