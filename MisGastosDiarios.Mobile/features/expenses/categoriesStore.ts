// Notificador mínimo de "las categorías cambiaron".
// Como no usamos React Query, las pantallas/modales con useExpenseCategories o
// useExpenseSuperCategories se suscriben acá y refetchean cuando se crea/edita/borra
// una categoría o super categoría desde cualquier parte del árbol (p. ej. los modales
// de Agregar/Importar que viven en el tab layout, no en la pantalla de Categorías).

type Listener = () => void

const listeners = new Set<Listener>()

export function notifyCategoriesChanged(): void {
  listeners.forEach(listener => listener())
}

export function subscribeCategoriesChanged(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
