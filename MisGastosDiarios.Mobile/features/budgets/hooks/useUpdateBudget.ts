import { useState } from 'react'
import { Alert } from 'react-native'
import { budgetsApi, UpdateBudgetDto } from '../api/budgetsApi'

export function useUpdateBudget() {
  const [isLoading, setIsLoading] = useState(false)

  async function updateBudget(data: UpdateBudgetDto, onSuccess?: () => void) {
    setIsLoading(true)
    try {
      await budgetsApi.updateBudget(data)
      onSuccess?.()
    } catch (e) {
      Alert.alert('No se pudo guardar', e instanceof Error ? e.message : 'Error al guardar el presupuesto')
    } finally {
      setIsLoading(false)
    }
  }

  return { updateBudget, isLoading }
}
