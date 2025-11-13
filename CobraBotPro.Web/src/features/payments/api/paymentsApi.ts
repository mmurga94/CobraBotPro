import { apiClient } from '../../../shared/api/apiClient'
import type { PaymentsByDebtorResponse, AddDirectPaymentDto, AddDirectPaymentResponse, AddCascadePaymentDto, AddCascadePaymentResponse } from '../types'

export const paymentsApi = {
  getPaymentsByDebtor: async (debtorId: number): Promise<PaymentsByDebtorResponse> => {
    return apiClient.get<PaymentsByDebtorResponse>(`/payments/debtor/${debtorId}`)
  },

  addDirectPayment: async (data: AddDirectPaymentDto): Promise<AddDirectPaymentResponse> => {
    return apiClient.post<AddDirectPaymentResponse>('/payments/direct', data)
  },

  addCascadePayment: async (data: AddCascadePaymentDto): Promise<AddCascadePaymentResponse> => {
    return apiClient.post<AddCascadePaymentResponse>('/payments/cascade', data)
  },
}
