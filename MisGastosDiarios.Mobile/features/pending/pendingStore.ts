// Notificador mínimo de "los gastos pendientes cambiaron", igual que expensesStore.
// Lo usan el badge del tab bar y la pantalla de revisión para mantenerse en sync
// cuando llega una push o termina un sync de Outlook.

type Listener = () => void

const listeners = new Set<Listener>()

export function notifyPendingChanged(): void {
  listeners.forEach(listener => listener())
}

export function subscribePendingChanged(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
