// Notificador mínimo de "los ingresos cambiaron", igual que expensesStore: la lista del mes y las
// sugerencias (que miran 12 meses) se refrescan cuando se guarda o borra un ingreso.

type Listener = () => void

const listeners = new Set<Listener>()

export function notifyIncomesChanged(): void {
  listeners.forEach(listener => listener())
}

export function subscribeIncomesChanged(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
