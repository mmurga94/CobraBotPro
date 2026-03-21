import { useState, useEffect } from 'react'
import { expenseCategoriesApi, ExpenseCategory } from '../api/expenseCategoriesApi'

export function useExpenseCategories() {
  const [data, setData] = useState<ExpenseCategory[]>([])

  useEffect(() => {
    expenseCategoriesApi.getCategories()
      .then(setData)
      .catch(() => {})
  }, [])

  return data
}
