import { apiClient } from '../../../shared/api/apiClient'
import type { Debtor } from '../types'

export const debtorApi = {
  getDebtors: async (): Promise<Debtor[]> => {
    return apiClient.get<Debtor[]>('/debtors')
  },
}
