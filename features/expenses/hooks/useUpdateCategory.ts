import { useState } from 'react'
import { expenseCategoriesApi, UpdateExpenseCategoryDto } from '../api/expenseCategoriesApi'

export function useUpdateCategory() {
  const [isLoading, setIsLoading] = useState(false)

  async function updateCategory(data: UpdateExpenseCategoryDto, onSuccess?: () => void) {
    setIsLoading(true)
    try {
      await expenseCategoriesApi.updateCategory(data)
      onSuccess?.()
    } catch {
      // silencioso
    } finally {
      setIsLoading(false)
    }
  }

  return { updateCategory, isLoading }
}
