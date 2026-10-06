import { useEffect, useSyncExternalStore } from 'react'
import { subscribeExpensesChanged } from '@/features/expenses/expensesStore'
import { onClearPersistedCaches } from '@/lib/persistedCache'
import { analysisApi } from '../api/analysisApi'
import { ExpenseAnalysis } from '../types'

type AnalysisState = {
  data: ExpenseAnalysis | null
  isLoading: boolean
  error: string | null
}

const initial: AnalysisState = { data: null, isLoading: false, error: null }

// Caché en memoria del tab Analizar (tendencias, hábitos e insights, ya calculados en el backend): al
// ir y volver se ve al instante y se revalida por detrás.
let state = initial
const listeners = new Set<() => void>()
let inFlight = false
let refetchQueued = false
// Sube al cerrar sesión: la respuesta de un fetch que salió antes es del usuario anterior.
let generation = 0

function setState(patch: Partial<AnalysisState>) {
  state = { ...state, ...patch }
  listeners.forEach(listener => listener())
}

function revalidate() {
  if (inFlight) return
  inFlight = true
  const requested = generation
  setState({ isLoading: true, error: null })
  analysisApi.getAnalysis()
    .then(data => {
      if (requested === generation) setState({ data })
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
  else if (state.data) revalidate()
})

// Al cerrar sesión: los datos son de ese usuario.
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

/** Tendencias de 6 y 12 meses, hábitos de cada rango, insights y pagos fijos (GET /expense-analysis). */
export function useExpenseAnalysis() {
  const snapshot = useSyncExternalStore(subscribe, () => state)

  useEffect(() => {
    if (!state.data) revalidate()
  }, [])

  return { ...snapshot, refetch: revalidate }
}
