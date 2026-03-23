import { useState, useEffect, useCallback } from 'react'
import { expenseSuperCategoriesApi, ExpenseSuperCategory } from '../api/expenseSuperCategoriesApi'

export function useExpenseSuperCategories() {
  const [data, setData] = useState<ExpenseSuperCategory[]>([])

  const refetch = useCallback(() => {
    expenseSuperCategoriesApi.getSuperCategories().then(setData).catch(() => {})
  }, [])

  useEffect(() => { refetch() }, [refetch])

  return { superCategories: data, refetch }
}
