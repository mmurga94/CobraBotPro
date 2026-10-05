import { apiClient } from '@/lib/apiClient'
import { Savings } from '../types'

export const savingsApi = {
  getSavings: (): Promise<Savings> =>
    apiClient.get('/savings'),
  /** Lo que tenía ahorrado al empezar a contar; desde startDate se suman ingresos y se restan gastos. */
  setInitialSavings: (amount: number, startDate: string): Promise<void> =>
    apiClient.put('/savings/initial', { amount, startDate }),
}
