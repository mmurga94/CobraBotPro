import { apiClient } from '@/lib/apiClient'
import { PaymentMethod, PaymentMethodType } from '../types'

export type SavePaymentMethodDto = { name: string; type: PaymentMethodType }

export const paymentMethodsApi = {
  // El backend agrega "Efectivo" si el usuario todavía no lo tiene, así que nunca viene vacía.
  getPaymentMethods: (): Promise<PaymentMethod[]> =>
    apiClient.get<PaymentMethod[]>('/payment-methods'),
  createPaymentMethod: (data: SavePaymentMethodDto): Promise<{ paymentMethodId: number }> =>
    apiClient.post('/payment-methods', data),
  updatePaymentMethod: (id: number, data: SavePaymentMethodDto): Promise<void> =>
    apiClient.put(`/payment-methods/${id}`, data),
  deletePaymentMethod: (id: number): Promise<void> =>
    apiClient.delete(`/payment-methods/${id}`),
}
