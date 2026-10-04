// Notificador mínimo de "los gastos cambiaron".
// Como no usamos React Query, las pantallas con useExpenses se suscriben acá
// y refetchean cuando se crea/edita/borra un gasto desde cualquier parte del árbol
// (p. ej. los modales de Agregar/Importar que viven en el tab layout, no en la pantalla).

type Listener = () => void

const listeners = new Set<Listener>()

export function notifyExpensesChanged(): void {
  listeners.forEach(listener => listener())
}

export function subscribeExpensesChanged(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
