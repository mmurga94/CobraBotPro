import { useState, useEffect } from 'react'
import { Dialog } from '../../../shared/components/ui/dialog'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { useUpdateTag } from '../hooks/useUpdateTag'
import type { ExpenseTag } from '../types'

interface EditTagDialogProps {
  tag: ExpenseTag
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditTagDialog({ tag, open, onOpenChange }: EditTagDialogProps) {
  const { mutateAsync, isPending } = useUpdateTag()
  const [name, setName] = useState(tag.name)
  const [color, setColor] = useState(tag.color)

  useEffect(() => {
    setName(tag.name)
    setColor(tag.color)
  }, [tag])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await mutateAsync({ id: tag.id, name, color })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Editar Tag">
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="space-y-1">
          <Label htmlFor="edit-tag-name">Nombre</Label>
          <Input
            id="edit-tag-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            className="bg-gray-700 border-gray-600 text-white"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="edit-tag-color">Color</Label>
          <div className="flex items-center gap-3">
            <input
              id="edit-tag-color"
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
            {isPending ? 'Guardando...' : 'Guardar Cambios'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
