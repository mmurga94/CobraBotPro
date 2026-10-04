import { useState } from 'react'
import { Alert } from 'react-native'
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
    } catch (e) {
      Alert.alert('No se pudo guardar', e instanceof Error ? e.message : 'Error al guardar la super categoría')
    } finally {
      setIsLoading(false)
    }
  }

  return { updateSuperCategory, isLoading }
}
