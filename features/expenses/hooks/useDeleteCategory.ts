import { useState } from 'react'
import { expenseCategoriesApi } from '../api/expenseCategoriesApi'

export function useDeleteCategory() {
  const [isDeleting, setIsDeleting] = useState(false)

  async function deleteCategory(id: number, onSuccess?: () => void) {
    setIsDeleting(true)
    try {
      await expenseCategoriesApi.deleteCategory(id)
      onSuccess?.()
    } catch {
      setIsDeleting(false)
    }
  }

  return { deleteCategory, isDeleting }
}
