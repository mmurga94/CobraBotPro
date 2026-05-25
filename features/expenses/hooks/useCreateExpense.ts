import { useState } from 'react'
import { expensesApi } from '../api/expensesApi'
import { notifyExpensesChanged } from '../expensesStore'
import { CreateExpenseDto, BulkCreateExpenseItem } from '../types'

export function useCreateExpense() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function createExpense(data: CreateExpenseDto): Promise<void> {
    setIsLoading(true)
    setError(null)
    try {
      await expensesApi.createExpense(data)
      notifyExpensesChanged()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al crear gasto'
      setError(msg)
      throw e
    } finally {
      setIsLoading(false)
    }
  }

  async function bulkCreate(items: BulkCreateExpenseItem[]): Promise<void> {
    setIsLoading(true)
    setError(null)
    try {
      await expensesApi.bulkCreateExpenses(items)
      notifyExpensesChanged()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al crear gastos'
      setError(msg)
      throw e
    } finally {
      setIsLoading(false)
    }
  }

  return { createExpense, bulkCreate, isLoading, error }
}
