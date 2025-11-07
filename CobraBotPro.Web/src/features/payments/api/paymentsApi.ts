import { apiClient } from '../../../shared/api/apiClient'
import type { PaymentsByDebtorResponse } from '../types'

export const paymentsApi = {
  getPaymentsByDebtor: async (debtorId: number): Promise<PaymentsByDebtorResponse> => {
    return apiClient.get<PaymentsByDebtorResponse>(`/payments/debtor/${debtorId}`)
  },
}
