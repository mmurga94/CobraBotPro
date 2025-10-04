import { apiClient } from '../../../shared/api/apiClient'
import type { Debtor } from '../types'

export interface WhatsAppMessageResponse {
  phone: string
  message: string
  whatsapp_url: string
}

export const debtorApi = {
  getDebtors: async (): Promise<Debtor[]> => {
    return apiClient.get<Debtor[]>('/debtors')
  },

  getWhatsAppMessage: async (debtorId: number, dueDate?: string): Promise<WhatsAppMessageResponse> => {
    const params = dueDate ? `?dueDate=${dueDate}` : ''
    return apiClient.get<WhatsAppMessageResponse>(`/debtors/${debtorId}/whatsapp-message${params}`)
  },
}
