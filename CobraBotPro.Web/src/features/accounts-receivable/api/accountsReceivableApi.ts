import { apiClient } from '../../../shared/api/apiClient'
import type { AccountReceivable } from '../types'

export const accountsReceivableApi = {
  getAccountsReceivable: async (): Promise<AccountReceivable[]> => {
    return apiClient.get<AccountReceivable[]>('/accounts-receivable')
  },

  getAccountsByDebtor: async (debtorId: number): Promise<AccountReceivable[]> => {
    return apiClient.get<AccountReceivable[]>(`/accounts-receivable/debtor/${debtorId}`)
  },
}
