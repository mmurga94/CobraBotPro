import { useContext, useState } from 'react'
import { useAtomValue } from 'jotai'
import { Dialog } from '../../../shared/components/ui/dialog'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { useUpdateExpense } from '../hooks/useUpdateExpense'
import { useCategories } from '../hooks/useCategories'
import { useTags } from '../hooks/useTags'
import { TagSelector } from './TagSelector'
import { AlertContext } from '../../../app/providers/AlertProvider'
import { localCurrencyAtom } from '../../settings/atoms/settingsAtom'
import { SUPPORTED_CURRENCIES } from '../../settings/types'
import type { Currency, Expense } from '../types'

interface EditExpenseDialogProps {
  expense: Expense
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditExpenseDialog({ expense, open, onOpenChange }: EditExpenseDialogProps) {
  const { mutateAsync, isPending } = useUpdateExpense()
  const { data: categories = [] } = useCategories()
  const { data: tags = [] } = useTags()
  const alertContext = useContext(AlertContext)
  const localCurrency = useAtomValue(localCurrencyAtom)
  const localInfo = SUPPORTED_CURRENCIES.find((c) => c.code === localCurrency)

  const [amount, setAmount] = useState(String(expense.amount))
  const [description, setDescription] = useState(expense.description)
  const [detail, setDetail] = useState(expense.detail ?? '')
  const [date, setDate] = useState(expense.date.split('T')[0])
  const [categoryId, setCategoryId] = useState<string>(expense.categoryId ? String(expense.categoryId) : '')
  const [currency, setCurrency] = useState<Currency>(expense.currency ?? 'PEN')
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>(expense.tags?.map((t) => t.id) ?? [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await mutateAsync({
        id: expense.id,
        data: {
          amount: parseFloat(amount),
          description,
          date: new Date(date).toISOString(),
          categoryId: categoryId ? parseInt(categoryId) : undefined,
          currency,
          detail: detail || undefined,
          tagIds: selectedTagIds,
        },
      })
      alertContext?.showAlert({
        variant: 'success',
        title: 'Gasto actualizado',
        description: `"${description}" por $${amount}`,
      })
      onOpenChange(false)
    } catch (error) {
      alertContext?.showAlert({
        variant: 'destructive',
        title: 'Error al actualizar el gasto',
        description: error instanceof Error ? error.message : 'Ocurrió un error inesperado',
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Editar Gasto">
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="space-y-1">
          <Label htmlFor="edit-amount">Monto</Label>
          <div className="flex gap-2">
            <div className="flex rounded-md border border-gray-600 overflow-hidden flex-shrink-0">
              <button
                type="button"
                onClick={() => setCurrency(localCurrency)}
                className={`px-3 py-2 text-sm font-medium transition-colors ${currency === localCurrency ? 'bg-yellow-500 text-black' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
              >
                {localInfo?.symbol} {localInfo?.name ?? localCurrency}
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`px-3 py-2 text-sm font-medium transition-colors ${currency === 'USD' ? 'bg-yellow-500 text-black' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
              >
                $ Dólares
              </button>
            </div>
            <Input
              id="edit-amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="bg-gray-700 border-gray-600 text-white"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="edit-description">Descripción</Label>
          <Input
            id="edit-description"
            type="text"
            placeholder="Ej. Gasolina, supermercado..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            maxLength={500}
            className="bg-gray-700 border-gray-600 text-white"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="edit-detail">Detalle (opcional)</Label>
          <Input
            id="edit-detail"
            type="text"
            placeholder="Ej. Adidas (alias del comercio)"
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            maxLength={200}
            className="bg-gray-700 border-gray-600 text-white"
          />
        </div>

        {categories.length > 0 && (
          <div className="space-y-1">
            <Label htmlFor="edit-category">Categoría</Label>
            <select
              id="edit-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-md bg-gray-700 border border-gray-600 text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
            >
              <option value="">Sin categoría</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {tags.length > 0 && (
          <div className="space-y-1">
            <Label>Tags</Label>
            <TagSelector tags={tags} selectedIds={selectedTagIds} onChange={setSelectedTagIds} />
          </div>
        )}

        <div className="space-y-1">
          <Label htmlFor="edit-date">Fecha</Label>
          <Input
            id="edit-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="bg-gray-700 border-gray-600 text-white"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="border-gray-600 text-gray-300 hover:bg-gray-700"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isPending}
            className="bg-yellow-500 hover:bg-yellow-600 text-black"
          >
            {isPending ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
