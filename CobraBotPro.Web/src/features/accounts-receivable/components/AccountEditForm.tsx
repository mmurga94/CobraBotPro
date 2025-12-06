import { useState } from 'react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Textarea } from '../../../shared/components/ui/textarea'
import { Label } from '../../../shared/components/ui/label'
import type { AccountReceivable, UpdateAccountsReceivableDto } from '../types'

interface AccountEditFormProps {
  account: AccountReceivable
  onSubmit: (data: UpdateAccountsReceivableDto) => Promise<void>
  onCancel: () => void
  isLoading: boolean
}

const MAX_DESCRIPTION_LENGTH = 500

export function AccountEditForm({
  account,
  onSubmit,
  onCancel,
  isLoading
}: AccountEditFormProps) {
  const [description, setDescription] = useState(account.description)
  const [amount, setAmount] = useState(account.amount.toString())
  const [dueDate, setDueDate] = useState(account.due_date || '')
  const [errors, setErrors] = useState<{
    description?: string
    amount?: string
  }>({})

  const validate = (): boolean => {
    const newErrors: typeof errors = {}

    // Validate description
    if (!description.trim()) {
      newErrors.description = 'La descripción es requerida'
    } else if (description.length > MAX_DESCRIPTION_LENGTH) {
      newErrors.description = `La descripción no puede exceder ${MAX_DESCRIPTION_LENGTH} caracteres`
    }

    // Validate amount
    if (!amount.trim()) {
      newErrors.amount = 'El monto es requerido'
    } else {
      const numAmount = parseFloat(amount)
      if (isNaN(numAmount) || numAmount <= 0) {
        newErrors.amount = 'El monto debe ser mayor a 0'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validate()) {
      return
    }

    const data: UpdateAccountsReceivableDto = {
      id: account.account_receivable_id,
      description: description.trim(),
      amount: parseFloat(amount),
      dueDate: dueDate || null
    }

    await onSubmit(data)
  }

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    // Allow only numbers and decimal point
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setAmount(value)
      if (errors.amount) {
        setErrors(prev => ({ ...prev, amount: undefined }))
      }
    }
  }

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(e.target.value)
    if (errors.description) {
      setErrors(prev => ({ ...prev, description: undefined }))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="edit-description" className="text-gray-200">
          Descripción <span className="text-red-500">*</span>
        </Label>
        <Textarea
          id="edit-description"
          value={description}
          onChange={handleDescriptionChange}
          className="bg-gray-700 border-gray-600 text-white"
          placeholder="Ej: Cuota Enero 2025, Servicio de consultoría..."
          disabled={isLoading}
          rows={3}
        />
        <div className="flex justify-between items-center text-xs">
          <span className="text-red-500">{errors.description}</span>
          <span className={`${description.length > MAX_DESCRIPTION_LENGTH ? 'text-red-500' : 'text-gray-400'}`}>
            {description.length}/{MAX_DESCRIPTION_LENGTH}
          </span>
        </div>
      </div>

      {/* Amount */}
      <div className="space-y-2">
        <Label htmlFor="edit-amount" className="text-gray-200">
          Monto <span className="text-red-500">*</span>
        </Label>
        <Input
          id="edit-amount"
          type="text"
          value={amount}
          onChange={handleAmountChange}
          className="bg-gray-700 border-gray-600 text-white"
          placeholder="0.00"
          disabled={isLoading}
        />
        {errors.amount && (
          <span className="text-xs text-red-500">{errors.amount}</span>
        )}
      </div>

      {/* Due Date */}
      <div className="space-y-2">
        <Label htmlFor="edit-dueDate" className="text-gray-200">
          Fecha de Vencimiento
        </Label>
        <Input
          id="edit-dueDate"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="bg-gray-700 border-gray-600 text-white"
          disabled={isLoading}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-4">
        <Button
          type="submit"
          disabled={isLoading}
          className="flex-1 bg-blue-600 hover:bg-blue-700"
        >
          {isLoading ? 'Guardando...' : 'Guardar Cambios'}
        </Button>
        <Button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          variant="outline"
          className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-700"
        >
          Cancelar
        </Button>
      </div>
    </form>
  )
}
