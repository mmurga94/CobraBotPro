import { useState } from 'react'
import { expenseSuperCategoriesApi } from '../api/expenseSuperCategoriesApi'

export function useDeleteSuperCategory() {
  const [isDeleting, setIsDeleting] = useState(false)

  async function deleteSuperCategory(id: number, onSuccess?: () => void) {
    setIsDeleting(true)
    try {
      await expenseSuperCategoriesApi.deleteSuperCategory(id)
      onSuccess?.()
    } catch {
      setIsDeleting(false)
    }
  }

  return { deleteSuperCategory, isDeleting }
}
