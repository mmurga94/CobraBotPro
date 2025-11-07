import { X, ArrowUp, ArrowDown } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import type { SortField, SortDirection } from '../../accounts-receivable/types'

type PaymentFilter = 'unpaid' | 'paid' | 'all'

interface DebtorFiltersProps {
  paymentFilter: PaymentFilter
  onPaymentFilterChange: (filter: PaymentFilter) => void
  selectedDate: string
  onDateChange: (date: string) => void
  onClearDate: () => void
  sortField: SortField
  onSortFieldChange: (field: SortField) => void
  sortDirection: SortDirection
  onSortDirectionChange: (direction: SortDirection) => void
}

export function DebtorFilters({
  paymentFilter,
  onPaymentFilterChange,
  selectedDate,
  onDateChange,
  onClearDate,
  sortField,
  onSortFieldChange,
  sortDirection,
  onSortDirectionChange
}: DebtorFiltersProps) {
  return (
    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700 mb-6">
      <h3 className="text-white font-semibold mb-3">Filtros</h3>
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-gray-400 text-sm">Estado:</label>
          <select
            value={paymentFilter}
            onChange={(e) => onPaymentFilterChange(e.target.value as PaymentFilter)}
            className="h-9 rounded-md border border-gray-700 bg-gray-700 px-3 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="unpaid">No pagadas</option>
            <option value="paid">Pagadas</option>
            <option value="all">Todas</option>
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
          <label className="text-gray-400 text-sm">Ordenar por:</label>
          <select
            value={sortField}
            onChange={(e) => onSortFieldChange(e.target.value as SortField)}
            className="h-9 rounded-md border border-gray-700 bg-gray-700 px-3 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="dueDate">Fecha de vencimiento</option>
            <option value="amount">Monto</option>
          </select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onSortDirectionChange(sortDirection === 'asc' ? 'desc' : 'asc')}
            className="border-gray-600 text-gray-300 hover:bg-gray-700 h-9"
            title={sortDirection === 'asc' ? 'Ascendente' : 'Descendente'}
          >
            {sortDirection === 'asc' ? (
              <ArrowUp className="w-4 h-4" />
            ) : (
              <ArrowDown className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
