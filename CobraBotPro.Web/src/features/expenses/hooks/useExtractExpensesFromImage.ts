import { useMutation } from '@tanstack/react-query'
import { expensesApi } from '../api/expensesApi'

export function useExtractExpensesFromImage() {
  return useMutation({
    mutationFn: (formData: FormData) => expensesApi.extractFromImage(formData),
  })
}
