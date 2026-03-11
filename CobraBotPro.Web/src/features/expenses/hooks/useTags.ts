import { useQuery } from '@tanstack/react-query'
import { expenseTagsApi } from '../api/expenseTagsApi'

export function useTags() {
  return useQuery({
    queryKey: ['expense-tags'],
    queryFn: () => expenseTagsApi.getTags(),
  })
}
