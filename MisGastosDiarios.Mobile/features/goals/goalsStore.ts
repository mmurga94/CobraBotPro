// Notificador mínimo de "las metas cambiaron", igual que incomesStore: la lista se refresca cuando se
// guarda o borra una meta desde el modal.

type Listener = () => void

const listeners = new Set<Listener>()

export function notifyGoalsChanged(): void {
  listeners.forEach(listener => listener())
}

export function subscribeGoalsChanged(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
