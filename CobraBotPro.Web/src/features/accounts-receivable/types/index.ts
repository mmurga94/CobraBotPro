export interface AccountReceivable {
  account_receivable_id: number
  user_id: string
  debtor_id: number
  debtor_name: string
  description: string
  amount: number
  amount_paid: number
  balance: number
  created_at: string
  due_date: string | null
  paid: boolean
}

export interface CreateAccountsReceivableDto {
  debtorId: number
  description: string
  amount: number
  dueDate?: string  // Format: "YYYY-MM-DD"
}

export interface UpdateAccountsReceivableDto {
  id: number
  description: string
  amount: number
  dueDate?: string | null  // Format: "YYYY-MM-DD"
}

export type AccountStatus = 'paid' | 'overdue' | 'due-soon' | 'current'

export type SortField = 'dueDate' | 'amount' | 'debtorName'
export type SortDirection = 'asc' | 'desc'

export interface DashboardSummary {
  totalReceivable: number
  overdue: number
  dueSoon: number
  paid: number
}

export function getAccountStatus(account: AccountReceivable): AccountStatus {
  if (account.paid) return 'paid'

  if (!account.due_date) return 'current'

  const today = new Date()
  const dueDate = new Date(account.due_date)
  const diffTime = dueDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return 'overdue'
  if (diffDays <= 7) return 'due-soon'
  return 'current'
}

export function getDaysOverdue(account: AccountReceivable): number {
  if (!account.due_date || account.paid) return 0

  const today = new Date()
  const dueDate = new Date(account.due_date)
  const diffTime = today.getTime() - dueDate.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  return diffDays > 0 ? diffDays : 0
}
