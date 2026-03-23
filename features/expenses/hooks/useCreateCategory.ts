import { useState } from 'react'
import { expenseCategoriesApi, CreateExpenseCategoryDto } from '../api/expenseCategoriesApi'

export function useCreateCategory() {
  const [isLoading, setIsLoading] = useState(false)

  async function createCategory(data: CreateExpenseCategoryDto, onSuccess?: () => void) {
    setIsLoading(true)
    try {
      await expenseCategoriesApi.createCategory(data)
      onSuccess?.()
    } catch {
      // silencioso
    } finally {
      setIsLoading(false)
    }
  }

  return { createCategory, isLoading }
}
