import { useState } from 'react'
import { expensesApi } from '../api/expensesApi'

export function useDeleteExpense() {
  const [isDeleting, setIsDeleting] = useState(false)

  async function deleteExpense(id: number, onSuccess?: () => void) {
    setIsDeleting(true)
    try {
      await expensesApi.deleteExpense(id)
      onSuccess?.()
      // No resetear isDeleting en éxito — el componente se desmonta
    } catch {
      setIsDeleting(false)
    }
  }

  return { deleteExpense, isDeleting }
}
