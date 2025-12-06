import { apiClient } from '../../../shared/api/apiClient'
import type { AccountReceivable, CreateAccountsReceivableDto, UpdateAccountsReceivableDto } from '../types'

export const accountsReceivableApi = {
  getAccountsReceivable: async (dueDate?: string, paid?: boolean, debtorIds?: number[]): Promise<AccountReceivable[]> => {
    const params = new URLSearchParams()
    if (dueDate) params.append('dueDate', dueDate)
    if (paid !== undefined) params.append('paid', paid.toString())
    debtorIds?.forEach(id => params.append('debtorIds', id.toString()))
    const queryString = params.toString()
    return apiClient.get<AccountReceivable[]>(`/accounts-receivable${queryString ? `?${queryString}` : ''}`)
  },

  getAccountsByDebtor: async (debtorId: number, dueDate?: string, paid?: boolean): Promise<AccountReceivable[]> => {
    const params = new URLSearchParams()
    if (dueDate) params.append('dueDate', dueDate)
    if (paid !== undefined) params.append('paid', paid.toString())
    const queryString = params.toString()
    return apiClient.get<AccountReceivable[]>(`/accounts-receivable/debtor/${debtorId}${queryString ? `?${queryString}` : ''}`)
  },

  createAccountsReceivable: async (data: CreateAccountsReceivableDto): Promise<void> => {
    return apiClient.post('/accounts-receivable', data)
  },

  updateAccountsReceivable: async (data: UpdateAccountsReceivableDto): Promise<void> => {
    return apiClient.put('/accounts-receivable', data)
  },
}
