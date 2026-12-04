// Notificador mínimo de "las deudas cambiaron", igual que incomesStore: al guardar un deudor, una deuda o un
// pago desde un modal se refrescan la lista de "Me deben" y el detalle del deudor (las dos pantallas pueden
// estar montadas en el Stack).

type Listener = () => void

const listeners = new Set<Listener>()

export function notifyDebtsChanged(): void {
  listeners.forEach(listener => listener())
}

export function subscribeDebtsChanged(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
