import { useState } from 'react'
import { expensesApi } from '../api/expensesApi'
import { UpdateExpenseDto } from '../types'

export function useUpdateExpense() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function updateExpense(id: number, data: UpdateExpenseDto, onSuccess?: () => void) {
    setIsLoading(true)
    setError(null)
    try {
      await expensesApi.updateExpense(id, data)
      onSuccess?.()
    } catch {
      setError('Error al guardar los cambios')
    } finally {
      setIsLoading(false)
    }
  }

  return { updateExpense, isLoading, error }
}
