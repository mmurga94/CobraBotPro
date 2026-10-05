import { createPersistedCache } from '@/lib/persistedCache'
import { expenseCategoriesApi, ExpenseCategory } from '../api/expenseCategoriesApi'
import { subscribeCategoriesChanged } from '../categoriesStore'

// Caché compartida y persistida: el mazo de cards (p. ej. al abrir la revisión desde una push con
// la app cerrada) y el alta muestran las categorías al instante en vez de esperar el fetch.
const categoriesCache = createPersistedCache<ExpenseCategory[]>(
  'cache:expense-categories',
  expenseCategoriesApi.getCategories,
  [],
)

// Refetch cuando se crea/edita/borra una categoría desde cualquier parte
// (p. ej. la pantalla de Categorías, mientras los modales de alta siguen montados).
subscribeCategoriesChanged(categoriesCache.refetchAfterChange)

export function useExpenseCategories() {
  return { categories: categoriesCache.useData(), refetch: categoriesCache.refetch }
}
