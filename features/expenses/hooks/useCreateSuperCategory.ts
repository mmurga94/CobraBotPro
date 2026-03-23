import { useState } from 'react'
import { expenseSuperCategoriesApi, CreateExpenseSuperCategoryDto } from '../api/expenseSuperCategoriesApi'

export function useCreateSuperCategory() {
  const [isLoading, setIsLoading] = useState(false)

  async function createSuperCategory(data: CreateExpenseSuperCategoryDto, onSuccess?: () => void) {
    setIsLoading(true)
    try {
      await expenseSuperCategoriesApi.createSuperCategory(data)
      onSuccess?.()
    } catch {
      // silencioso
    } finally {
      setIsLoading(false)
    }
  }

  return { createSuperCategory, isLoading }
}
