import { apiClient } from '../../../shared/api/apiClient'
import type { Debtor, CreateDebtorDto } from '../types'

export interface WhatsAppMessageResponse {
  phone: string
  message: string
  whatsapp_url: string
}

export const debtorApi = {
  getDebtors: async (dueDate?: string): Promise<Debtor[]> => {
    const params = dueDate ? `?dueDate=${dueDate}` : ''
    return apiClient.get<Debtor[]>(`/debtors${params}`)
  },

  createDebtor: async (data: CreateDebtorDto): Promise<Debtor> => {
    return apiClient.post<Debtor>('/debtors', data)
  },

  updateDebtor: async (id: number, name: string, phone?: string): Promise<void> => {
    return apiClient.put<void>('/debtors', { id, name, phone })
  },

  getWhatsAppMessage: async (debtorId: number, dueDate?: string): Promise<WhatsAppMessageResponse> => {
    const params = dueDate ? `?dueDate=${dueDate}` : ''
    return apiClient.get<WhatsAppMessageResponse>(`/debtors/${debtorId}/whatsapp-message${params}`)
  },

  deleteDebtor: async (debtorId: number): Promise<void> => {
    return apiClient.delete<void>(`/debtors?debtorId=${debtorId}`)
  },
}
