import { useState, useEffect } from 'react'
import { expenseTagsApi } from '../api/expenseTagsApi'
import { ExpenseTag } from '../types'

export function useExpenseTags() {
  const [data, setData] = useState<ExpenseTag[]>([])

  useEffect(() => {
    expenseTagsApi.getTags()
      .then(setData)
      .catch(() => {})
  }, [])

  return data
}
