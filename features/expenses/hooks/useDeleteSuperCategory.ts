import { useState } from 'react'
import { expenseSuperCategoriesApi } from '../api/expenseSuperCategoriesApi'
import { notifyCategoriesChanged } from '../categoriesStore'

export function useDeleteSuperCategory() {
  const [isDeleting, setIsDeleting] = useState(false)

  async function deleteSuperCategory(id: number, onSuccess?: () => void) {
    setIsDeleting(true)
    try {
      await expenseSuperCategoriesApi.deleteSuperCategory(id)
      notifyCategoriesChanged()
      onSuccess?.()
    } catch {
      setIsDeleting(false)
    }
  }

  return { deleteSuperCategory, isDeleting }
}
