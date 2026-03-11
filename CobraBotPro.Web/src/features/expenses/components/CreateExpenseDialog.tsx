import { useContext, useState } from 'react'
import { useAtomValue } from 'jotai'
import { Dialog } from '../../../shared/components/ui/dialog'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { useCreateExpense } from '../hooks/useCreateExpense'
import { useCategories } from '../hooks/useCategories'
import { useTags } from '../hooks/useTags'
import { TagSelector } from './TagSelector'
import { AlertContext } from '../../../app/providers/AlertProvider'
import { localCurrencyAtom } from '../../settings/atoms/settingsAtom'
import { SUPPORTED_CURRENCIES, currencySymbol } from '../../settings/types'
import type { Currency } from '../types'

interface CreateExpenseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function todayISODate() {
  return new Date().toISOString().split('T')[0]
}

export function CreateExpenseDialog({ open, onOpenChange }: CreateExpenseDialogProps) {
  const { mutateAsync, isPending } = useCreateExpense()
  const { data: categories = [] } = useCategories()
  const { data: tags = [] } = useTags()
  const alertContext = useContext(AlertContext)
  const localCurrency = useAtomValue(localCurrencyAtom)
  const localInfo = SUPPORTED_CURRENCIES.find((c) => c.code === localCurrency)

  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [detail, setDetail] = useState('')
  const [date, setDate] = useState(todayISODate())
  const [categoryId, setCategoryId] = useState<string>('')
  const [currency, setCurrency] = useState<Currency>(localCurrency)
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await mutateAsync({
        amount: parseFloat(amount),
        description,
        date: new Date(date).toISOString(),
        categoryId: categoryId ? parseInt(categoryId) : undefined,
        currency,
        detail: detail || undefined,
        tagIds: selectedTagIds,
      })
      alertContext?.showAlert({
        variant: 'success',
        title: 'Gasto registrado',
        description: `"${description}" por ${currencySymbol(currency)}${amount}`,
      })
      setAmount('')
      setDescription('')
      setDetail('')
      setDate(todayISODate())
      setCategoryId('')
      setCurrency(localCurrency)
      setSelectedTagIds([])
      onOpenChange(false)
    } catch (error) {
      alertContext?.showAlert({
        variant: 'destructive',
        title: 'Error al registrar el gasto',
        description: error instanceof Error ? error.message : 'Ocurrió un error inesperado',
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Registrar Gasto">
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="space-y-1">
          <Label htmlFor="amount">Monto</Label>
          <div className="flex gap-2">
            <div className="flex rounded-md border border-gray-600 overflow-hidden flex-shrink-0">
              <button
                type="button"
                onClick={() => setCurrency(localCurrency)}
                className={`px-3 py-2 text-sm font-medium transition-colors ${currency === localCurrency ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
              >
                {localInfo?.symbol} {localInfo?.name ?? localCurrency}
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`px-3 py-2 text-sm font-medium transition-colors ${currency === 'USD' ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
              >
                $ Dólares
              </button>
            </div>
            <Input
              id="amount"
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
          <Label htmlFor="description">Descripción</Label>
          <Input
            id="description"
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
          <Label htmlFor="detail">Detalle (opcional)</Label>
          <Input
            id="detail"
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
            <Label htmlFor="category">Categoría</Label>
            <select
              id="category"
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
          <Label htmlFor="date">Fecha</Label>
          <Input
            id="date"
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
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            {isPending ? 'Guardando...' : 'Registrar Gasto'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
