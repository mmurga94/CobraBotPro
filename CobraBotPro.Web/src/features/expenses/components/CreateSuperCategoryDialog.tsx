import { useState, useEffect } from 'react'
import { Dialog } from '../../../shared/components/ui/dialog'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { useCreateSuperCategory } from '../hooks/useCreateSuperCategory'
import { useExpenseSuperCategories } from '../hooks/useExpenseSuperCategories'

const PALETTE = [
  '#f43f5e',
  '#fb923c',
  '#facc15',
  '#4ade80',
  '#2dd4bf',
  '#38bdf8',
  '#60a5fa',
  '#818cf8',
  '#c084fc',
  '#e879f9',
  '#f472b6',
  '#fb7185',
  '#34d399',
  '#a3e635',
]

function pickSuggestedColor(takenColors: string[]): string {
  const taken = new Set(takenColors.map(c => c.toLowerCase()))
  return PALETTE.find(c => !taken.has(c.toLowerCase())) ?? PALETTE[0]
}

interface CreateSuperCategoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateSuperCategoryDialog({ open, onOpenChange }: CreateSuperCategoryDialogProps) {
  const { mutateAsync, isPending } = useCreateSuperCategory()
  const { data: superCategories } = useExpenseSuperCategories()
  const [name, setName] = useState('')
  const [color, setColor] = useState('#6366f1')

  useEffect(() => {
    if (open) {
      const taken = (superCategories ?? []).map(s => s.color)
      setColor(pickSuggestedColor(taken))
      setName('')
    }
  }, [open, superCategories])

  const takenColors = new Set((superCategories ?? []).map(s => s.color.toLowerCase()))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await mutateAsync({ name, color })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Nueva Super Categoría">
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="space-y-1">
          <Label htmlFor="super-cat-name">Nombre</Label>
          <Input
            id="super-cat-name"
            type="text"
            placeholder="Ej. Hogar, Transporte, Ocio..."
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
            {isPending ? 'Creando...' : 'Crear Super Categoría'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
