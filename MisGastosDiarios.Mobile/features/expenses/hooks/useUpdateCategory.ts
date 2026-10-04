import { useState } from 'react'
import { Alert } from 'react-native'
import { expenseCategoriesApi, UpdateExpenseCategoryDto } from '../api/expenseCategoriesApi'
import { notifyCategoriesChanged } from '../categoriesStore'

export function useUpdateCategory() {
  const [isLoading, setIsLoading] = useState(false)

  async function updateCategory(data: UpdateExpenseCategoryDto, onSuccess?: () => void) {
    setIsLoading(true)
    try {
      await expenseCategoriesApi.updateCategory(data)
      notifyCategoriesChanged()
      onSuccess?.()
    } catch (e) {
      Alert.alert('No se pudo guardar', e instanceof Error ? e.message : 'Error al guardar la categoría')
    } finally {
      setIsLoading(false)
    }
  }

  return { updateCategory, isLoading }
}
