import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'

interface DebtorEditFormProps {
  initialName: string
  initialPhone?: string
  onSave: (name: string, phone?: string) => Promise<void>
  onCancel: () => void
  isLoading: boolean
}

export function DebtorEditForm({
  initialName,
  initialPhone,
  onSave,
  onCancel,
  isLoading
}: DebtorEditFormProps) {
  const [name, setName] = useState(initialName)
  const [phone, setPhone] = useState(initialPhone || '')

  const handleSave = async () => {
    if (name.trim()) {
      await onSave(name, phone || undefined)
    }
  }

  return (
    <div className="flex-1 space-y-3">
      <div>
        <label className="text-sm text-gray-400 mb-1 block">Nombre</label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="bg-gray-700 border-gray-600 text-white"
          placeholder="Nombre del deudor"
          disabled={isLoading}
        />
      </div>
      <div>
        <label className="text-sm text-gray-400 mb-1 block">Teléfono</label>
        <Input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="bg-gray-700 border-gray-600 text-white"
          placeholder="Número de teléfono"
          disabled={isLoading}
        />
      </div>
      <div className="flex gap-2">
        <Button
          onClick={handleSave}
          disabled={isLoading || !name.trim()}
          className="bg-green-600 hover:bg-green-700"
          size="sm"
        >
          <Check className="w-4 h-4 mr-1" />
          {isLoading ? 'Guardando...' : 'Guardar'}
        </Button>
        <Button
          onClick={onCancel}
          disabled={isLoading}
          variant="outline"
          className="border-gray-600 text-gray-300 hover:bg-gray-700"
          size="sm"
        >
          <X className="w-4 h-4 mr-1" />
          Cancelar
        </Button>
      </div>
    </div>
  )
}
