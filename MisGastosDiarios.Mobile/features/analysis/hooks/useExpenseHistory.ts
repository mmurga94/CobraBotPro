import { useEffect, useSyncExternalStore } from 'react'
import { expensesApi } from '@/features/expenses/api/expensesApi'
import { subscribeExpensesChanged } from '@/features/expenses/expensesStore'
import { Expense } from '@/features/expenses/types'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { onClearPersistedCaches } from '@/lib/persistedCache'

/** Meses que trae el análisis: el mes en curso y los 12 anteriores (12 meses completos para comparar). */
export const HISTORY_MONTHS = 13

type HistoryState = {
  data: Expense[]
  /** Rango pedido (incluye el mes en curso entero, por las cuotas con fecha futura). */
  from: string
  to: string
  loaded: boolean
  isLoading: boolean
  error: string | null
}

const initial: HistoryState = { data: [], from: '', to: '', loaded: false, isLoading: false, error: null }

// Caché en memoria compartida por el tab Analizar y el detalle de categoría: al ir y volver se ve al
// instante y se revalida por detrás.
let state = initial
const listeners = new Set<() => void>()
let inFlight = false
let refetchQueued = false
// Sube al cerrar sesión: la respuesta de un fetch que salió antes es del usuario anterior.
let generation = 0

function setState(patch: Partial<HistoryState>) {
  state = { ...state, ...patch }
  listeners.forEach(listener => listener())
}

function historyRange(): [string, string] {
  const now = new Date()
  const from = new Date(now.getFullYear(), now.getMonth() - (HISTORY_MONTHS - 1), 1)
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  return [toLocalIsoDate(from), toLocalIsoDate(to)]
}

function revalidate() {
  if (inFlight) return
  inFlight = true
  const requested = generation
  const [from, to] = historyRange()
  setState({ isLoading: true, error: null })
  expensesApi.getExpenses(from, to)
    .then(data => {
      if (requested === generation) setState({ data, from, to, loaded: true })
    })
    .catch(e => {
      if (requested === generation) setState({ error: e instanceof Error ? e.message : String(e) })
    })
    .finally(() => {
      inFlight = false
      setState({ isLoading: false })
      if (refetchQueued) {
        refetchQueued = false
        revalidate()
      }
    })
}

// Un gasto creado o editado con la pantalla abierta: un fetch en curso puede traer datos de antes del
// cambio, así que se encola otro. Si nadie abrió Analizar todavía, no hace falta traer nada.
subscribeExpensesChanged(() => {
  if (inFlight) refetchQueued = true
  else if (state.loaded) revalidate()
})

// Al cerrar sesión: los gastos son de ese usuario.
onClearPersistedCaches(() => {
  generation++
  refetchQueued = false
  setState(initial)
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Gastos del mes en curso y los 12 anteriores, para tendencias, hábitos e insights. */
export function useExpenseHistory() {
  const snapshot = useSyncExternalStore(subscribe, () => state)

  useEffect(() => {
    if (!state.loaded) revalidate()
  }, [])

  return { ...snapshot, refetch: revalidate }
}
