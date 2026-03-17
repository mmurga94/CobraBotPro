import { useState } from 'react'
import { useAtomValue } from 'jotai'
import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useDeleteExpense } from '../hooks/useDeleteExpense'
import { EditExpenseDialog } from './EditExpenseDialog'
import type { Expense } from '../types'
import { currencySymbol } from '../types'
import { localCurrencyAtom } from '../../settings/atoms/settingsAtom'

interface ExpenseCardProps {
  expense: Expense
}

export function ExpenseCard({ expense }: ExpenseCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const { mutate: deleteExpense, isPending } = useDeleteExpense()
  const localCurrency = useAtomValue(localCurrencyAtom)
  const isForeignCurrency = expense.currency !== localCurrency

  const handleDelete = () => {
    if (confirmDelete) {
      deleteExpense(expense.id)
    } else {
      setConfirmDelete(true)
    }
  }

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 flex flex-row items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-white font-medium truncate">{expense.description}</p>
        {expense.detail && (
          <p className="text-gray-400 text-sm truncate">{expense.detail}</p>
        )}
        {expense.categoryName && (
          <span
            className="inline-flex items-center gap-1 mt-2 text-xs font-medium px-2 py-0.5 rounded-full"
            style={{ backgroundColor: `${expense.categoryColor}22`, color: expense.categoryColor, border: `1px solid ${expense.categoryColor}44` }}
          >
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: expense.categoryColor }}
            />
            {expense.categoryName}
          </span>
        )}
        {expense.tags && expense.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {expense.tags.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
                style={{ backgroundColor: `${tag.color}22`, color: tag.color, border: `1px solid ${tag.color}44` }}
              >
                {tag.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <EditExpenseDialog expense={expense} open={isEditOpen} onOpenChange={setIsEditOpen} />

      <div className="flex flex-col items-end gap-2 sm:flex-shrink-0">
        <div className="flex items-center gap-1">
          {confirmDelete ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(false)}
                disabled={isPending}
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={handleDelete}
                disabled={isPending}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {isPending ? 'Borrando...' : 'Confirmar'}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditOpen(true)}
                className="text-gray-400 hover:text-yellow-400"
              >
                <Pencil className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDelete}
                className="text-gray-400 hover:text-red-400"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </>
          )}
        </div>
        <p className="text-xl font-bold text-green-400 whitespace-nowrap">
          {currencySymbol(expense.currency)}{expense.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
        </p>
        {isForeignCurrency && expense.localCurrencyAmount != null && (
          <div className="flex flex-col items-end">
            <p className="text-sm text-gray-400 whitespace-nowrap">
              ≈ {currencySymbol(localCurrency)}{expense.localCurrencyAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            </p>
            {expense.exchangeRate != null && (
              <p className="text-xs text-gray-500 whitespace-nowrap">TC: {expense.exchangeRate}</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
