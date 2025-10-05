interface DebtorAccountsSummaryProps {
  accountCount: number
  totalDebt: number
  selectedDate?: string
  formatDateDisplay?: (date: string) => string
}

export function DebtorAccountsSummary({
  accountCount,
  totalDebt,
  selectedDate,
  formatDateDisplay
}: DebtorAccountsSummaryProps) {
  return (
    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700 mb-6">
      {selectedDate && formatDateDisplay && (
        <p className="text-sm text-blue-400 mb-2">
          Con vencimiento: {formatDateDisplay(selectedDate)}
        </p>
      )}
      <div className="flex items-center gap-6">
        <div>
          <p className="text-gray-400 text-sm">Cuentas</p>
          <p className="text-white text-2xl font-bold">
            {accountCount} {accountCount === 1 ? 'cuenta' : 'cuentas'}
          </p>
        </div>
        <div className="h-12 w-px bg-gray-700" />
        <div>
          <p className="text-gray-400 text-sm">
            {selectedDate ? 'Deuda' : 'Deuda total'}
          </p>
          <p className="text-white text-2xl font-bold">
            S/ {totalDebt.toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  )
}
