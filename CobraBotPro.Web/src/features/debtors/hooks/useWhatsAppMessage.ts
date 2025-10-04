import { useQuery } from '@tanstack/react-query'
import { debtorApi } from '../api/debtorApi'

export function useWhatsAppMessage(debtorId: number, dueDate?: string) {
  return useQuery({
    queryKey: ['whatsapp-message', debtorId, dueDate],
    queryFn: () => debtorApi.getWhatsAppMessage(debtorId, dueDate),
    enabled: false, // Solo ejecutar manualmente con refetch
  })
}
