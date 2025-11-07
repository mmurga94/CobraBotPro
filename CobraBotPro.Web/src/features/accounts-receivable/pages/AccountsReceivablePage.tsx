import { useState, useMemo, useEffect } from 'react'
import { DollarSign, Loader2, AlertCircle } from 'lucide-react'
import { useAccountsReceivable } from '../hooks/useAccountsReceivable'
import { SummaryCards } from '../components/SummaryCards'
import { AccountCard } from '../components/AccountCard'
import { AccountTable } from '../components/AccountTable'
import { ViewToggle } from '../components/ViewToggle'
import { AccountsReceivableFilters } from '../components/AccountsReceivableFilters'
import type { SortField, SortDirection } from '../types'

type PaymentFilter = 'all' | 'paid' | 'unpaid'
type ViewMode = 'cards' | 'table'

export function AccountsReceivablePage() {
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all')
  const [selectedDebtorIds, setSelectedDebtorIds] = useState<number[]>([])
  const [sortField, setSortField] = useState<SortField>('dueDate')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [isFilterExpanded, setIsFilterExpanded] = useState(false)
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem('accounts-receivable-view')
    return (saved as ViewMode) || 'cards'
  })

  // Persist view mode to localStorage
  useEffect(() => {
    localStorage.setItem('accounts-receivable-view', viewMode)
  }, [viewMode])

  // Convert payment filter to boolean for API
  const paid = paymentFilter === 'all' ? undefined : paymentFilter === 'paid'

  const { data: accounts, isLoading, isError, error } = useAccountsReceivable(
    selectedDate || undefined,
    paid,
    selectedDebtorIds.length > 0 ? selectedDebtorIds : undefined
  )

  // Sort accounts based on selected field and direction
  const sortedAccounts = useMemo(() => {
    if (!accounts) return []

    const sorted = [...accounts].sort((a, b) => {
      let comparison = 0

      switch (sortField) {
        case 'dueDate':
          // Handle null due dates - push them to the end
          if (!a.due_date && !b.due_date) comparison = 0
          else if (!a.due_date) comparison = 1
          else if (!b.due_date) comparison = -1
          else comparison = new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
          break
        case 'amount':
          comparison = a.amount - b.amount
          break
        case 'debtorName':
          comparison = a.debtor_name.localeCompare(b.debtor_name, 'es')
          break
      }

      return sortDirection === 'asc' ? comparison : -comparison
    })

    return sorted
  }, [accounts, sortField, sortDirection])

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Cargando cuentas por cobrar...</p>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Error al cargar cuentas</h2>
          <p className="text-gray-400">{error?.message || 'Ocurrió un error desconocido'}</p>
        </div>
      </div>
    )
  }

  if (!accounts || accounts.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <div className="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
            <DollarSign className="w-12 h-12 text-gray-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">No hay cuentas por cobrar</h1>
          <p className="text-gray-400 text-lg">Comienza registrando tu primera cuenta</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full bg-gradient-to-br from-gray-900 via-gray-800 to-black overflow-auto">
      <div className="max-w-7xl mx-auto p-6 pt-16 md:pt-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Cuentas por Cobrar</h1>
          <p className="text-gray-400">
            {accounts.length} {accounts.length === 1 ? 'cuenta registrada' : 'cuentas registradas'}
          </p>
        </div>
        
        {/* Summary Cards */}
        <SummaryCards
          accounts={accounts}
          isExpanded={isSummaryExpanded}
          onToggleExpanded={setIsSummaryExpanded}
        />

        {/* Filters */}
        <AccountsReceivableFilters
          paymentFilter={paymentFilter}
          onPaymentFilterChange={setPaymentFilter}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          onClearDate={() => setSelectedDate('')}
          selectedDebtorIds={selectedDebtorIds}
          onDebtorFilterChange={setSelectedDebtorIds}
          sortField={sortField}
          onSortFieldChange={setSortField}
          sortDirection={sortDirection}
          onSortDirectionChange={setSortDirection}
          isExpanded={isFilterExpanded}
          onToggleExpanded={setIsFilterExpanded}
          accountCount={sortedAccounts.length}
        />

        {/* Accounts List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">Detalle de Cuentas</h2>
            <ViewToggle view={viewMode} onViewChange={setViewMode} />
          </div>
          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedAccounts.map((account) => (
                <AccountCard key={account.account_receivable_id} account={account} />
              ))}
            </div>
          ) : (
            <AccountTable accounts={sortedAccounts} />
          )}
        </div>
      </div>
    </div>
  )
}
