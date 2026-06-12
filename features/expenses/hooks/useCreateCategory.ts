import { useState } from 'react'
import { Alert } from 'react-native'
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
    } catch (e) {
      Alert.alert('No se pudo guardar', e instanceof Error ? e.message : 'Error al guardar la categoría')
    } finally {
      setIsLoading(false)
    }
  }

  return { createCategory, isLoading }
}
