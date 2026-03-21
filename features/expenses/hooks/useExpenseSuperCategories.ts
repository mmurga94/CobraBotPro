import { useState, useEffect } from 'react'
import { expenseSuperCategoriesApi, ExpenseSuperCategory } from '../api/expenseSuperCategoriesApi'

export function useExpenseSuperCategories() {
  const [data, setData] = useState<ExpenseSuperCategory[]>([])

  useEffect(() => {
    expenseSuperCategoriesApi.getSuperCategories()
      .then(setData)
      .catch(() => {})
  }, [])

  return data
}
