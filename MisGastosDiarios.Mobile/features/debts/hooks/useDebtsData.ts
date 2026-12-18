import { useCallback, useEffect, useRef, useState } from 'react'
import { debtsApi } from '../api/debtsApi'
import { subscribeDebtsChanged } from '../debtsStore'
import { Debt, Debtor, Payment, SplitTemplate } from '../types'

const NO_DEBTORS: Debtor[] = []
const NO_DEBTS: Debt[] = []
const NO_PAYMENTS: Payment[] = []
const NO_TEMPLATES: SplitTemplate[] = []

/**
 * GET de la feature: se pide al montar, al cambiar `key`, con `refetch` (devuelve la promesa, para el
 * "tirar para actualizar") y cada vez que algo avisa `notifyDebtsChanged`. Mientras recarga deja los datos
 * anteriores, así la lista no parpadea.
 */
function useDebtsRequest<T>(key: string, load: () => Promise<T>, initial: T) {
  const [data, setData] = useState<T>(initial)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const loadRef = useRef(load)
  loadRef.current = load
  // Solo la última respuesta cuenta (si cambió `key` o se pidió dos veces seguidas).
  const lastRequest = useRef(0)

  const refetch = useCallback(async () => {
    const request = ++lastRequest.current
    setIsLoading(true)
    setError(null)
    try {
      const result = await loadRef.current()
      if (request === lastRequest.current) setData(result)
    } catch (e) {
      if (request === lastRequest.current) setError(e instanceof Error ? e.message : String(e))
    } finally {
      if (request === lastRequest.current) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refetch()
  }, [key, refetch])

  useEffect(() => subscribeDebtsChanged(() => void refetch()), [refetch])

  return { data, isLoading, error, refetch }
}

export function useDebtors() {
  return useDebtsRequest('debtors', debtsApi.getDebtors, NO_DEBTORS)
}

/** Las deudas sin pagar de todos: para lo vencido y lo próximo de cada deudor en la lista. */
export function useUnpaidDebts() {
  return useDebtsRequest('unpaid-debts', debtsApi.getUnpaidDebts, NO_DEBTS)
}

/** Todas las deudas del deudor, pagadas o no. */
export function useDebtorDebts(debtorId: number) {
  return useDebtsRequest(`debts:${debtorId}`, () => debtsApi.getDebtsByDebtor(debtorId), NO_DEBTS)
}

/** Sus pagos, del más nuevo al más viejo (así los ordena el backend). */
export function useDebtorPayments(debtorId: number) {
  return useDebtsRequest(`payments:${debtorId}`, () => debtsApi.getPaymentsByDebtor(debtorId), NO_PAYMENTS)
}

/** Las plantillas de reparto ("Me lo deben" de un consumo entre varios). */
export function useSplitTemplates() {
  return useDebtsRequest('split-templates', debtsApi.getSplitTemplates, NO_TEMPLATES)
}
