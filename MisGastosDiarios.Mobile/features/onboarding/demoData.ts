import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'

// Datos de ejemplo de las demos del onboarding. Nada de esto llega a la cuenta.

// Ids sintéticos (negativos), como las categorías locales del onboarding.
export const DEMO_CATEGORIES: ExpenseCategory[] = [
  { id: -1, name: 'Transporte', color: '#60a5fa', icon: 'car' },
  { id: -2, name: 'Restaurantes', color: '#fb923c', icon: 'restaurant' },
  { id: -3, name: 'Supermercado', color: '#4ade80', icon: 'cart' },
  { id: -4, name: 'Servicios', color: '#facc15', icon: 'flash' },
]

export function demoCategoryName(id: number | string): string | undefined {
  return DEMO_CATEGORIES.find(c => String(c.id) === String(id))?.name
}

// Lo que dibuja la captura de ejemplo (MockStatement) y lo que "lee" la demo de la foto.
export const DEMO_PHOTO_ITEMS: { description: string; amount: number; categoryId: number }[] = [
  { description: 'Uber', amount: 12.9, categoryId: -1 },
  { description: 'Starbucks', amount: 18.5, categoryId: -2 },
  { description: 'Plaza Vea', amount: 64.3, categoryId: -3 },
]

// La push de ejemplo, con categoría automática.
export const DEMO_PUSH = { description: 'Rappi', amount: 25.4, categoryId: -2 }

// "Tu mes": lo gastado a la fecha, por categoría (suma `spent`) y contra el mes pasado al mismo día (`change`),
// lo que se gastó todo el mes pasado y un presupuesto.
export const DEMO_MONTH = {
  spent: 1240.5,
  previousAtThisPoint: 1348.2,
  previousTotal: 2950,
  projection: 2890,
  budget: 3000,
  byCategory: [
    { name: 'Supermercado', color: '#4ade80', icon: 'cart', value: 420.3, change: 0.06 },
    { name: 'Restaurantes', color: '#fb923c', icon: 'restaurant', value: 318.4, change: 0.24 },
    { name: 'Transporte', color: '#60a5fa', icon: 'car', value: 196.8, change: -0.18 },
    { name: 'Servicios', color: '#facc15', icon: 'flash', value: 185, change: 0 },
    { name: 'Otros', color: '#6b7280', icon: 'pricetag', value: 120, change: -0.31 },
  ],
  categoryBudget: { name: 'Restaurantes', icon: 'restaurant', color: '#fb923c', spent: 318.4, amount: 380 },
}
