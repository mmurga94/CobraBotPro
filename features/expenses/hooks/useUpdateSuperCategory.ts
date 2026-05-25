import { useState } from 'react'
import { expenseSuperCategoriesApi, UpdateExpenseSuperCategoryDto } from '../api/expenseSuperCategoriesApi'
import { notifyCategoriesChanged } from '../categoriesStore'

export function useUpdateSuperCategory() {
  const [isLoading, setIsLoading] = useState(false)

  async function updateSuperCategory(data: UpdateExpenseSuperCategoryDto, onSuccess?: () => void) {
    setIsLoading(true)
    try {
      await expenseSuperCategoriesApi.updateSuperCategory(data)
      notifyCategoriesChanged()
      onSuccess?.()
    } catch {
      // silencioso
    } finally {
      setIsLoading(false)
    }
  }

  return { updateSuperCategory, isLoading }
}
