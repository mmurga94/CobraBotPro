import { useState } from 'react'
import { Alert } from 'react-native'
import { budgetsApi } from '../api/budgetsApi'

export function useDeleteBudget() {
  const [isLoading, setIsLoading] = useState(false)

  async function deleteBudget(id: number, onSuccess?: () => void) {
    setIsLoading(true)
    try {
      await budgetsApi.deleteBudget(id)
      onSuccess?.()
    } catch (e) {
      Alert.alert('No se pudo eliminar', e instanceof Error ? e.message : 'Error al eliminar el presupuesto')
    } finally {
      setIsLoading(false)
    }
  }

  return { deleteBudget, isLoading }
}
