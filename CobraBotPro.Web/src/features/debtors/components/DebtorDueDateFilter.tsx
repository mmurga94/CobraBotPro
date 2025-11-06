import { X, ChevronDown } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'

interface DebtorDueDateFilterProps {
  selectedDate: string
  onDateChange: (date: string) => void
  onClearDate: () => void
  debtorCount?: number
  isExpanded: boolean
  onToggleExpanded: (value: boolean) => void
}

export function DebtorDueDateFilter({
  selectedDate,
  onDateChange,
  onClearDate,
  debtorCount,
  isExpanded,
  onToggleExpanded
}: DebtorDueDateFilterProps) {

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
              <label className="text-gray-400 text-sm">
                Mostrar deudores con deudas vencidas hasta:
              </label>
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
            {selectedDate && debtorCount !== undefined && (
              <div className="text-sm text-gray-400">
                {debtorCount === 0
                  ? 'No hay deudores con deudas vencidas hasta esta fecha'
                  : `${debtorCount} deudor${debtorCount !== 1 ? 'es' : ''} encontrado${debtorCount !== 1 ? 's' : ''}`
                }
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
