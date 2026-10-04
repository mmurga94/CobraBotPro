import { useState } from 'react'
import { Alert } from 'react-native'
import { budgetsApi, CreateBudgetDto } from '../api/budgetsApi'

export function useCreateBudget() {
  const [isLoading, setIsLoading] = useState(false)

  async function createBudget(data: CreateBudgetDto, onSuccess?: () => void) {
    setIsLoading(true)
    try {
      await budgetsApi.createBudget(data)
      onSuccess?.()
    } catch (e) {
      Alert.alert('No se pudo guardar', e instanceof Error ? e.message : 'Error al guardar el presupuesto')
    } finally {
      setIsLoading(false)
    }
  }

  return { createBudget, isLoading }
}
