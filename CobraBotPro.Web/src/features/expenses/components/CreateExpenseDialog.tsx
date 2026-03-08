import { useContext, useState } from 'react'
import { Dialog } from '../../../shared/components/ui/dialog'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { useCreateExpense } from '../hooks/useCreateExpense'
import { useCategories } from '../hooks/useCategories'
import { AlertContext } from '../../../app/providers/AlertProvider'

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
  const alertContext = useContext(AlertContext)

  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(todayISODate())
  const [categoryId, setCategoryId] = useState<string>('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await mutateAsync({
        amount: parseFloat(amount),
        description,
        date: new Date(date).toISOString(),
        categoryId: categoryId ? parseInt(categoryId) : undefined,
      })
      alertContext?.showAlert({
        variant: 'success',
        title: 'Gasto registrado',
        description: `"${description}" por $${amount}`,
      })
      setAmount('')
      setDescription('')
      setDate(todayISODate())
      setCategoryId('')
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
