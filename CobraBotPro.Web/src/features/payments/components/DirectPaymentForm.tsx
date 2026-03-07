import { useState, useEffect } from 'react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import type { AddDirectPaymentDto } from '../types'

interface DirectPaymentFormProps {
  debtorId: number
  accountsReceivableId: number
  currentBalance: number
  accountDescription: string
  onSubmit: (data: AddDirectPaymentDto) => Promise<void>
  onCancel: () => void
  isLoading: boolean
}

export function DirectPaymentForm({
  debtorId,
  accountsReceivableId,
  currentBalance,
  accountDescription,
  onSubmit,
  onCancel,
  isLoading
}: DirectPaymentFormProps) {
  const [amount, setAmount] = useState(currentBalance.toString())
  const [description, setDescription] = useState('')
  const [paymentDate, setPaymentDate] = useState('')
  const [errors, setErrors] = useState<{
    amount?: string
  }>({})

  // Set default date to today
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    setPaymentDate(today)
  }, [])

  const validate = (): boolean => {
    const newErrors: typeof errors = {}

    // Validate amount
    if (!amount.trim()) {
      newErrors.amount = 'El monto es requerido'
    } else {
      const numAmount = parseFloat(amount)
      if (isNaN(numAmount) || numAmount <= 0) {
        newErrors.amount = 'El monto debe ser mayor a 0'
      } else if (numAmount > currentBalance) {
        newErrors.amount = `El monto no puede superar el saldo pendiente (S/ ${currentBalance.toFixed(2)})`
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

    const data: AddDirectPaymentDto = {
      debtorId,
      accountsReceivableId,
      amount: parseFloat(amount),
      description: description.trim() || undefined,
    }

    if (paymentDate) {
      data.paymentDate = paymentDate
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

  const calculateRemainingBalance = () => {
    const numAmount = parseFloat(amount)
    if (isNaN(numAmount)) return currentBalance
    return Math.max(0, currentBalance - numAmount)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Account Info */}
      <div className="bg-gray-700/50 p-3 rounded-md space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-300">Cuenta:</span>
          <span className="text-white font-medium">{accountDescription}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-300">Saldo actual:</span>
          <span className="text-yellow-400 font-bold">S/ {currentBalance.toFixed(2)}</span>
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

      {/* Remaining Balance Preview */}
      {amount && !errors.amount && parseFloat(amount) > 0 && (
        <div className="bg-blue-900/30 border border-blue-700/50 p-3 rounded-md">
          <div className="flex justify-between text-sm">
            <span className="text-blue-300">Saldo restante después del pago:</span>
            <span className="text-blue-200 font-bold">S/ {calculateRemainingBalance().toFixed(2)}</span>
          </div>
        </div>
      )}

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

      {/* Payment Date */}
      <div className="space-y-2">
        <Label htmlFor="paymentDate" className="text-gray-200">
          Fecha de Pago
        </Label>
        <Input
          id="paymentDate"
          type="date"
          value={paymentDate}
          onChange={(e) => setPaymentDate(e.target.value)}
          className="bg-gray-700 border-gray-600 text-white"
          disabled={isLoading}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-4">
        <Button
          type="submit"
          disabled={isLoading}
          className="flex-1 bg-green-600 hover:bg-green-700"
        >
          {isLoading ? 'Procesando...' : 'Registrar Pago'}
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
