import { useState } from 'react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { AlertCircle, Info } from 'lucide-react'
import type { AddCascadePaymentDto } from '../types'

interface CascadePaymentFormProps {
  debtorId: number
  totalUnpaidDebt: number
  onSubmit: (data: AddCascadePaymentDto) => Promise<void>
  onCancel: () => void
  isLoading: boolean
}

export function CascadePaymentForm({
  debtorId,
  totalUnpaidDebt,
  onSubmit,
  onCancel,
  isLoading
}: CascadePaymentFormProps) {
  const [amount, setAmount] = useState(totalUnpaidDebt.toString())
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<{
    amount?: string
  }>({})
  const [showOverpaymentWarning, setShowOverpaymentWarning] = useState(false)

  const validate = (): boolean => {
    const newErrors: typeof errors = {}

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

    const data: AddCascadePaymentDto = {
      debtorId,
      totalAmount: parseFloat(amount),
      description: description.trim() || undefined,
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

      // Check for overpayment
      const numAmount = parseFloat(value)
      if (!isNaN(numAmount) && numAmount > totalUnpaidDebt) {
        setShowOverpaymentWarning(true)
      } else {
        setShowOverpaymentWarning(false)
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Info about cascade payment */}
      <div className="bg-blue-900/30 border border-blue-700/50 p-3 rounded-md flex gap-2">
        <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-blue-200">
          El pago se distribuirá automáticamente empezando por las deudas más antiguas.
        </p>
      </div>

      {/* Total Debt Reference */}
      <div className="bg-gray-700/50 p-3 rounded-md">
        <div className="flex justify-between text-sm">
          <span className="text-gray-300">Deuda total pendiente:</span>
          <span className="text-yellow-400 font-bold">S/ {totalUnpaidDebt.toFixed(2)}</span>
        </div>
      </div>

      {/* Payment Amount */}
      <div className="space-y-2">
        <Label htmlFor="amount" className="text-gray-200">
          Monto a Pagar <span className="text-red-500">*</span>
        </Label>
        <Input
          id="amount"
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

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description" className="text-gray-200">
          Nota del pago <span className="text-gray-500 text-xs">(opcional)</span>
        </Label>
        <Input
          id="description"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="bg-gray-700 border-gray-600 text-white"
          placeholder="Ej: efectivo, Yape, transferencia..."
          maxLength={500}
          disabled={isLoading}
        />
      </div>

      {/* Overpayment Warning */}
      {showOverpaymentWarning && !errors.amount && (
        <div className="bg-orange-900/30 border border-orange-700/50 p-3 rounded-md flex gap-2">
          <AlertCircle className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="text-orange-200 font-semibold">Advertencia de sobrepago</p>
            <p className="text-orange-300 mt-1">
              El monto ingresado (S/ {parseFloat(amount).toFixed(2)}) excede la deuda total
              pendiente (S/ {totalUnpaidDebt.toFixed(2)}). El pago se aplicará solo hasta cubrir
              todas las deudas.
            </p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-4">
        <Button
          type="submit"
          disabled={isLoading}
          className="flex-1 bg-blue-600 hover:bg-blue-700"
        >
          {isLoading ? 'Procesando...' : 'Registrar Pago en Cascada'}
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
