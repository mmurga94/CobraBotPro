import { apiClient } from '@/lib/apiClient'

/** Fijo: se paga sí o sí (alquiler, cuotas), no avisa. Variable: avisa al 80% y al 100%. */
export type BudgetKind = 'Variable' | 'Fixed'

export type Budget = {
  id: number
  /** Monto base de cada mes, sin lo movido de o a otras partidas. */
  amount: number
  categoryId: number | null
  categoryName: string | null
  categoryColor: string | null
  categoryIcon: string | null
  superCategoryId: number | null
  superCategoryName: string | null
  superCategoryColor: string | null
  superCategoryIcon: string | null
  kind: BudgetKind
  /** Tope por semana (lunes a domingo); solo en los variables. */
  weeklyAmount: number | null
  /** Fondo compartido: varias categorías con un solo monto. Sin categoryId ni superCategoryId. */
  isPool: boolean
  /** Nombre, color e ícono del fondo compartido. */
  name: string | null
  color: string | null
  icon: string | null
  /** Categorías del fondo compartido. */
  categoryIds: number[]
  /** Lo que se le movió en el mes pedido: positivo si recibió, negativo si dio. */
  transferred: number
  /** El monto de ese mes: amount + transferred. */
  monthAmount: number
}

export type CreateBudgetDto = {
  categoryId?: number | null
  superCategoryId?: number | null
  /** Fondo compartido: sus categorías y su nombre (sin categoryId ni superCategoryId). */
  categoryIds?: number[]
  name?: string
  color?: string
  icon?: string
  kind?: BudgetKind
  weeklyAmount?: number | null
  amount: number
}

/** Sin `kind`, el backend deja el tipo y el tope semanal como estaban (así edita la app vieja). */
export type UpdateBudgetDto = {
  id: number
  amount: number
  kind?: BudgetKind
  weeklyAmount?: number | null
  categoryIds?: number[]
  name?: string
}

export type BudgetPeriod = 'Month' | 'Week'

export type BudgetStatusItem = {
  id: number
  name: string
  icon: string
  color: string
  kind: BudgetKind
  isPool: boolean
  monthAmount: number
  monthSpent: number
  monthRemaining: number
  weeklyAmount: number | null
  weekSpent: number | null
  weekRemaining: number | null
  hasUnknown: boolean
  /** Lo que de verdad queda: lo menor entre lo que le queda a la semana y al mes. */
  available: number
  availablePeriod: BudgetPeriod
  /** `available` repartido en los días que le quedan a ese período (0 si ya no queda). */
  perDay: number
}

export type BudgetStatus = {
  today: string
  weekStart: string
  weekEnd: string
  monthStart: string
  monthEnd: string
  /** Contando hoy. */
  daysLeftInWeek: number
  daysLeftInMonth: number
  budgets: BudgetStatusItem[]
}

/** Gasto promedio por mes de los últimos meses completos (hasta 3). */
export type BudgetAverages = {
  months: number
  from: string | null
  to: string | null
  categories: { categoryId: number; average: number }[]
  superCategories: { superCategoryId: number; average: number }[]
}

export type BudgetTransfer = {
  id: number
  /** Primer día del mes (yyyy-mm-01). */
  month: string
  fromBudgetId: number
  fromName: string
  toBudgetId: number
  toName: string
  amount: number
  createdAt: string
}

export type CreateBudgetTransferDto = {
  fromBudgetId: number
  toBudgetId: number
  amount: number
  /** Cualquier día del mes; sin él, el mes en curso. */
  month?: string
}

type BudgetJson = Pick<Budget, 'id' | 'amount'> & Partial<Budget>

/** Un backend sin los presupuestos nuevos no manda los campos nuevos: quedan como antes. */
function normalizeBudget(b: BudgetJson): Budget {
  return {
    categoryId: null,
    categoryName: null,
    categoryColor: null,
    categoryIcon: null,
    superCategoryId: null,
    superCategoryName: null,
    superCategoryColor: null,
    superCategoryIcon: null,
    name: null,
    color: null,
    icon: null,
    ...b,
    kind: b.kind ?? 'Variable',
    weeklyAmount: b.weeklyAmount ?? null,
    isPool: b.isPool ?? false,
    categoryIds: b.categoryIds ?? [],
    transferred: b.transferred ?? 0,
    monthAmount: b.monthAmount ?? b.amount,
  }
}

export const budgetsApi = {
  /** `month`: cualquier día del mes cuyo monto (con lo movido) se quiere; sin él, el mes en curso. */
  getBudgets: async (month?: string): Promise<Budget[]> => {
    const budgets = await apiClient.get<BudgetJson[]>(month ? `/budgets?month=${month}` : '/budgets')
    return budgets.map(normalizeBudget)
  },
  createBudget: (data: CreateBudgetDto): Promise<{ budgetId: number }> =>
    apiClient.post('/budgets', data),
  updateBudget: (data: UpdateBudgetDto): Promise<void> =>
    apiClient.put('/budgets', data),
  deleteBudget: (id: number): Promise<void> =>
    apiClient.delete(`/budgets/${id}`),
  getStatus: (): Promise<BudgetStatus> =>
    apiClient.get('/budgets/status'),
  getAverages: (): Promise<BudgetAverages> =>
    apiClient.get('/budgets/averages'),
  getTransfers: (month: string): Promise<BudgetTransfer[]> =>
    apiClient.get(`/budgets/transfers?month=${month}`),
  createTransfer: (data: CreateBudgetTransferDto): Promise<{ id: number }> =>
    apiClient.post('/budgets/transfers', data),
  deleteTransfer: (id: number): Promise<void> =>
    apiClient.delete(`/budgets/transfers/${id}`),
}
