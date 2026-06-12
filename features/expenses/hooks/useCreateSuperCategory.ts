import { useState } from 'react'
import { Alert } from 'react-native'
import { expenseSuperCategoriesApi, CreateExpenseSuperCategoryDto } from '../api/expenseSuperCategoriesApi'
import { notifyCategoriesChanged } from '../categoriesStore'

export function useCreateSuperCategory() {
  const [isLoading, setIsLoading] = useState(false)

  async function createSuperCategory(data: CreateExpenseSuperCategoryDto, onSuccess?: () => void) {
    setIsLoading(true)
    try {
      await expenseSuperCategoriesApi.createSuperCategory(data)
      notifyCategoriesChanged()
      onSuccess?.()
    } catch (e) {
      Alert.alert('No se pudo guardar', e instanceof Error ? e.message : 'Error al guardar la super categoría')
    } finally {
      setIsLoading(false)
    }
  }

  return { createSuperCategory, isLoading }
}
