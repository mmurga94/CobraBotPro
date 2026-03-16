import { useContext, useState } from 'react'
import { useAtomValue } from 'jotai'
import { Dialog } from '../../../shared/components/ui/dialog'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { useCreateExpense } from '../hooks/useCreateExpense'
import { useBulkCreateExpenses } from '../hooks/useBulkCreateExpenses'
import { useCategories } from '../hooks/useCategories'
import { useTags } from '../hooks/useTags'
import { TagSelector } from './TagSelector'
import { AlertContext } from '../../../app/providers/AlertProvider'
import { localCurrencyAtom } from '../../settings/atoms/settingsAtom'
import { SUPPORTED_CURRENCIES, currencySymbol } from '../../settings/types'
import type { BulkCreateExpenseItem, Currency } from '../types'

interface CreateExpenseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function todayISODate() {
  return new Date().toISOString().split('T')[0]
}

export function CreateExpenseDialog({ open, onOpenChange }: CreateExpenseDialogProps) {
  const { mutateAsync, isPending } = useCreateExpense()
  const { mutateAsync: bulkCreate, isPending: isBulkPending } = useBulkCreateExpenses()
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
  const [installments, setInstallments] = useState(false)
  const [installmentCount, setInstallmentCount] = useState(3)

  const pending = isPending || isBulkPending

  const resetForm = () => {
    setAmount('')
    setDescription('')
    setDetail('')
    setDate(todayISODate())
    setCategoryId('')
    setCurrency(localCurrency)
    setSelectedTagIds([])
    setInstallments(false)
    setInstallmentCount(3)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (installments) {
        const startDate = new Date(date)
        const items: BulkCreateExpenseItem[] = Array.from({ length: installmentCount }, (_, i) => {
          const d = new Date(startDate)
          d.setMonth(d.getMonth() + i)
          return {
            amount: parseFloat(amount),
            description: `${description} ${i + 1}/${installmentCount}`,
            date: d.toISOString(),
            categoryId: categoryId ? parseInt(categoryId) : undefined,
            currency,
            detail: detail || undefined,
            tagIds: selectedTagIds,
          }
        })
        await bulkCreate(items)
        alertContext?.showAlert({
          variant: 'success',
          title: 'Gastos en cuotas registrados',
          description: `"${description}" — ${installmentCount} cuotas de ${currencySymbol(currency)}${amount}`,
        })
      } else {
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
      }
      resetForm()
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
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="installments-toggle"
            checked={installments}
            onChange={e => setInstallments(e.target.checked)}
            className="w-4 h-4 accent-indigo-500"
          />
          <Label htmlFor="installments-toggle">Dividir en cuotas</Label>
          {installments && (
            <Input
              type="number"
              min={2}
              max={36}
              value={installmentCount}
              onChange={e => setInstallmentCount(Math.max(2, Math.min(36, parseInt(e.target.value) || 2)))}
              className="w-20 bg-gray-700 border-gray-600 text-white"
            />
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor="amount">{installments ? 'Monto por cuota' : 'Monto'}</Label>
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
            disabled={pending}
            className="border-gray-600 text-gray-300 hover:bg-gray-700"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={pending}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            {pending ? 'Guardando...' : 'Registrar Gasto'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
