import { X, ChevronDown } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { MultiSelect } from '../../../shared/components/ui/MultiSelect'
import { useDebtors } from '../../debtors/hooks/useDebtors'

type PaymentFilter = 'all' | 'paid' | 'unpaid'

interface AccountsReceivableFiltersProps {
  paymentFilter: PaymentFilter
  onPaymentFilterChange: (filter: PaymentFilter) => void
  selectedDate: string
  onDateChange: (date: string) => void
  onClearDate: () => void
  selectedDebtorIds: number[]
  onDebtorFilterChange: (ids: number[]) => void
  isExpanded: boolean
  onToggleExpanded: (value: boolean) => void
  accountCount?: number
}

export function AccountsReceivableFilters({
  paymentFilter,
  onPaymentFilterChange,
  selectedDate,
  onDateChange,
  onClearDate,
  selectedDebtorIds,
  onDebtorFilterChange,
  isExpanded,
  onToggleExpanded,
  accountCount
}: AccountsReceivableFiltersProps) {
  const { data: debtors, isLoading: debtorsLoading } = useDebtors()
  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 mb-6">
      <div
        className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-750 transition-colors rounded-t-lg"
        onClick={() => onToggleExpanded(!isExpanded)}
      >
        <h3 className="text-white font-semibold">Filtros</h3>
        <ChevronDown
          className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${
            isExpanded ? 'rotate-180' : ''
          }`}
        />
      </div>

      {isExpanded && (
        <div className="px-4 pb-4 pt-1" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <label className="text-gray-400 text-sm">Estado:</label>
              <select
                value={paymentFilter}
                onChange={(e) => onPaymentFilterChange(e.target.value as PaymentFilter)}
                className="h-9 rounded-md border border-gray-700 bg-gray-700 px-3 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="all">Todas</option>
                <option value="unpaid">No pagadas</option>
                <option value="paid">Pagadas</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-gray-400 text-sm">Vencimiento:</label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => onDateChange(e.target.value)}
                className="w-auto bg-gray-700 border-gray-700 text-white h-9"
              />
              {selectedDate && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onClearDate}
                  className="border-gray-600 text-gray-300 hover:bg-gray-700 h-9"
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <label className="text-gray-400 text-sm">Deudores:</label>
              <MultiSelect
                options={debtors?.map(d => ({
                  value: d.debtor_id,
                  label: d.name
                })) || []}
                value={selectedDebtorIds}
                onChange={(ids) => onDebtorFilterChange(ids as number[])}
                placeholder="Todos los deudores"
                disabled={debtorsLoading}
              />
            </div>
            {accountCount !== undefined && (
              <div className="text-sm text-gray-400">
                {accountCount === 0
                  ? 'No hay cuentas que coincidan con los filtros'
                  : `${accountCount} cuenta${accountCount !== 1 ? 's' : ''} encontrada${accountCount !== 1 ? 's' : ''}`
                }
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
