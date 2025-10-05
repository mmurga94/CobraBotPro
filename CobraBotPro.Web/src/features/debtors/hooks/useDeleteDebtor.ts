import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { debtorApi } from '../api/debtorApi'

export function useDeleteDebtor() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: (debtorId: number) => debtorApi.deleteDebtor(debtorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debtors'] })
      navigate('/deudores')
    },
  })
}
