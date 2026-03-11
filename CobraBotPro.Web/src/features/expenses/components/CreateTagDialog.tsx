import { useState } from 'react'
import { Dialog } from '../../../shared/components/ui/dialog'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { useCreateTag } from '../hooks/useCreateTag'

interface CreateTagDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateTagDialog({ open, onOpenChange }: CreateTagDialogProps) {
  const { mutateAsync, isPending } = useCreateTag()
  const [name, setName] = useState('')
  const [color, setColor] = useState('#f59e0b')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await mutateAsync({ name, color })
    setName('')
    setColor('#f59e0b')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Nuevo Tag">
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="space-y-1">
          <Label htmlFor="tag-name">Nombre</Label>
          <Input
            id="tag-name"
            type="text"
            placeholder="Ej. Gasto fijo, Urgente, Deducible..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            className="bg-gray-700 border-gray-600 text-white"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="tag-color">Color</Label>
          <div className="flex items-center gap-3">
            <input
              id="tag-color"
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
            {isPending ? 'Creando...' : 'Crear Tag'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
