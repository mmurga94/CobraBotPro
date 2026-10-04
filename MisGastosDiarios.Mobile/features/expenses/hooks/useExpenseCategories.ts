import { useState, useEffect, useCallback } from 'react'
import { expenseCategoriesApi, ExpenseCategory } from '../api/expenseCategoriesApi'
import { subscribeCategoriesChanged } from '../categoriesStore'

export function useExpenseCategories() {
  const [data, setData] = useState<ExpenseCategory[]>([])

  const refetch = useCallback(() => {
    expenseCategoriesApi.getCategories().then(setData).catch(() => {})
  }, [])

  useEffect(() => { refetch() }, [refetch])

  // Refetch cuando se crea/edita/borra una categoría desde cualquier parte
  // (p. ej. la pantalla de Categorías, mientras los modales de alta siguen montados).
  useEffect(() => subscribeCategoriesChanged(refetch), [refetch])

  return { categories: data, refetch }
}
