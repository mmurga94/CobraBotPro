import { Pencil } from 'lucide-react'

interface DebtorInfoHeaderProps {
  debtorName: string
  accountCount: number
  totalDebt: number
  selectedDate?: string
  formatDateDisplay?: (date: string) => string
  onEdit: () => void
}

export function DebtorInfoHeader({
  debtorName,
  accountCount,
  totalDebt,
  selectedDate,
  formatDateDisplay,
  onEdit
}: DebtorInfoHeaderProps) {
  return (
    <div className="flex-1">
      <div className="flex items-center gap-2 mb-2">
        <h1 className="text-3xl font-bold text-white">{debtorName}</h1>
        <button
          onClick={onEdit}
          className="text-gray-400 hover:text-white transition-colors"
          aria-label="Editar deudor"
        >
          <Pencil className="w-5 h-5" />
        </button>
      </div>
      {selectedDate && formatDateDisplay && (
        <p className="text-sm text-blue-400 mb-1">
          Con vencimiento: {formatDateDisplay(selectedDate)}
        </p>
      )}
      <p className="text-gray-400">
        {accountCount} {accountCount === 1 ? 'cuenta' : 'cuentas'}
      </p>
      <p className="text-gray-400">
        {selectedDate ? (
          <>Deuda: S/ {totalDebt.toFixed(2)}</>
        ) : (
          <>Deuda total: S/ {totalDebt.toFixed(2)}</>
        )}
      </p>
    </div>
  )
}
