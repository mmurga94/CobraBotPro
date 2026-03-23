import { useState, useEffect, useCallback } from 'react'
import { expenseCategoriesApi, ExpenseCategory } from '../api/expenseCategoriesApi'

export function useExpenseCategories() {
  const [data, setData] = useState<ExpenseCategory[]>([])

  const refetch = useCallback(() => {
    expenseCategoriesApi.getCategories().then(setData).catch(() => {})
  }, [])

  useEffect(() => { refetch() }, [refetch])

  return { categories: data, refetch }
}
