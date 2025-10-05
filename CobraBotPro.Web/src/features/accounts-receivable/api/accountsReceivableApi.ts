import { apiClient } from '../../../shared/api/apiClient'
import type { AccountReceivable } from '../types'

export const accountsReceivableApi = {
  getAccountsReceivable: async (): Promise<AccountReceivable[]> => {
    return apiClient.get<AccountReceivable[]>('/accounts-receivable')
  },

  getAccountsByDebtor: async (debtorId: number, dueDate?: string, paid?: boolean): Promise<AccountReceivable[]> => {
    const params = new URLSearchParams()
    if (dueDate) params.append('dueDate', dueDate)
    if (paid !== undefined) params.append('paid', paid.toString())
    const queryString = params.toString()
    return apiClient.get<AccountReceivable[]>(`/accounts-receivable/debtor/${debtorId}${queryString ? `?${queryString}` : ''}`)
  },
}
