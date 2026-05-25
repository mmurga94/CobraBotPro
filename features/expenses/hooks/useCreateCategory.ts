import { useState } from 'react'
import { expenseCategoriesApi, CreateExpenseCategoryDto } from '../api/expenseCategoriesApi'
import { notifyCategoriesChanged } from '../categoriesStore'

export function useCreateCategory() {
  const [isLoading, setIsLoading] = useState(false)

  async function createCategory(data: CreateExpenseCategoryDto, onSuccess?: (categoryId?: number) => void) {
    setIsLoading(true)
    try {
      const res = await expenseCategoriesApi.createCategory(data)
      notifyCategoriesChanged()
      onSuccess?.(res?.categoryId)
    } catch {
      // silencioso
    } finally {
      setIsLoading(false)
    }
  }

  return { createCategory, isLoading }
}
