import { useState } from 'react'
import { Dialog } from '../../../shared/components/ui/dialog'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { useCreateCategory } from '../hooks/useCreateCategory'

interface CreateCategoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateCategoryDialog({ open, onOpenChange }: CreateCategoryDialogProps) {
  const { mutateAsync, isPending } = useCreateCategory()
  const [name, setName] = useState('')
  const [color, setColor] = useState('#6366f1')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await mutateAsync({ name, color })
    setName('')
    setColor('#6366f1')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Nueva Categoría">
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="space-y-1">
          <Label htmlFor="cat-name">Nombre</Label>
          <Input
            id="cat-name"
            type="text"
            placeholder="Ej. Alimentación, Transporte..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            className="bg-gray-700 border-gray-600 text-white"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="cat-color">Color</Label>
          <div className="flex items-center gap-3">
            <input
              id="cat-color"
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-10 h-10 rounded cursor-pointer border border-gray-600 bg-transparent"
            />
            <span className="text-gray-400 text-sm">{color}</span>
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
            {isPending ? 'Creando...' : 'Crear Categoría'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
