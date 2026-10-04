import { useState, useEffect, useCallback } from 'react'
import { expenseSuperCategoriesApi, ExpenseSuperCategory } from '../api/expenseSuperCategoriesApi'
import { subscribeCategoriesChanged } from '../categoriesStore'

export function useExpenseSuperCategories() {
  const [data, setData] = useState<ExpenseSuperCategory[]>([])

  const refetch = useCallback(() => {
    expenseSuperCategoriesApi.getSuperCategories().then(setData).catch(() => {})
  }, [])

  useEffect(() => { refetch() }, [refetch])

  // Refetch cuando cambian categorías/super categorías desde cualquier parte.
  useEffect(() => subscribeCategoriesChanged(refetch), [refetch])

  return { superCategories: data, refetch }
}
