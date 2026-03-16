import { useState, useEffect } from 'react'
import { Dialog } from '../../../shared/components/ui/dialog'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { useUpdateCategory } from '../hooks/useUpdateCategory'
import { useCategories } from '../hooks/useCategories'
import type { ExpenseCategory } from '../types'

const PALETTE = [
  '#f43f5e', // rose-500 (vivid)
  '#fb923c', // orange-400
  '#facc15', // yellow-400
  '#4ade80', // green-400
  '#2dd4bf', // teal-400
  '#38bdf8', // sky-400
  '#60a5fa', // blue-400
  '#818cf8', // indigo-400
  '#c084fc', // purple-400
  '#e879f9', // fuchsia-400
  '#f472b6', // pink-400
  '#fb7185', // rose-400
  '#34d399', // emerald-400
  '#a3e635', // lime-400
]

interface EditCategoryDialogProps {
  category: ExpenseCategory
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditCategoryDialog({ category, open, onOpenChange }: EditCategoryDialogProps) {
  const { mutateAsync, isPending } = useUpdateCategory()
  const { data: categories } = useCategories()
  const [name, setName] = useState(category.name)
  const [color, setColor] = useState(category.color)

  useEffect(() => {
    setName(category.name)
    setColor(category.color)
  }, [category])

  const takenColors = new Set(
    (categories ?? []).filter(c => c.id !== category.id).map(c => c.color.toLowerCase())
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await mutateAsync({ id: category.id, name, color })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Editar Categoría">
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="space-y-1">
          <Label htmlFor="edit-cat-name">Nombre</Label>
          <Input
            id="edit-cat-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            className="bg-gray-700 border-gray-600 text-white"
          />
        </div>

        <div className="space-y-1">
          <Label>Color</Label>
          <div className="space-y-2">
            <div className="grid grid-cols-7 gap-2">
              {PALETTE.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  disabled={takenColors.has(c.toLowerCase())}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    takenColors.has(c.toLowerCase())
                      ? 'opacity-30 cursor-not-allowed'
                      : 'hover:scale-110'
                  } ${
                    color.toLowerCase() === c.toLowerCase()
                      ? 'ring-2 ring-white ring-offset-1 ring-offset-gray-800 scale-110'
                      : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-3 pt-1">
              <input
                type="color"
                value={color}
                onChange={e => setColor(e.target.value)}
                className="w-8 h-8 rounded cursor-pointer border border-gray-600 bg-transparent"
              />
              <span className="text-gray-400 text-sm">{color}</span>
            </div>
          </div>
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
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            {isPending ? 'Guardando...' : 'Guardar Cambios'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
