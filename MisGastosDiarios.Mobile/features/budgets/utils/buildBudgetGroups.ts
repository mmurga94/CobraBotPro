import { Budget, BudgetKind } from '@/features/budgets/api/budgetsApi'
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'
import { ExpenseSuperCategory } from '@/features/expenses/api/expenseSuperCategoriesApi'

export type Spent = { total: number; hasUnknown: boolean }

const emptySpent = (): Spent => ({ total: 0, hasUnknown: false })

function addSpent(into: Spent, from: Spent | undefined) {
  if (!from) return
  into.total += from.total
  into.hasUnknown = into.hasUnknown || from.hasUnknown
}

/** Una categoría hija dentro de un grupo de super. */
export type ChildRow = {
  category: ExpenseCategory
  spent: Spent
  /** Sub-meta de la hija (monto de su presupuesto en el mes), o null si no tiene. */
  budgetAmount: number | null
  budgetId: number | null
  budget: Budget | null
}

/** Fondo compartido: varias categorías con un solo monto. */
export type PoolRow = {
  budget: Budget
  spent: Spent
  categories: ExpenseCategory[]
}

/** Bloque de una super-categoría con su autoridad de presupuesto. */
export type SuperGroup = {
  superCategory: ExpenseSuperCategory
  ownBudgetId: number | null
  ownBudget: Budget | null
  /** Total que manda en el grupo: total propio, o derivado de las sub-metas. */
  effectiveTotal: number
  /** El total fue derivado de las hijas (la super no tiene total propio). */
  isDerived: boolean
  /** Gasto de TODAS las hijas (tengan o no monto). */
  spent: Spent
  /** Las hijas que no están en un fondo compartido. */
  children: ChildRow[]
  /** Fondos compartidos cuyas categorías son todas de esta super. */
  pools: PoolRow[]
  /** Suma de las sub-metas de las hijas y de los fondos. */
  childBudgetSum: number
  /** Las sub-metas suman más que el total propio de la super. */
  overWarning: boolean
  /**
   * Fija solo si todo lo de adentro con monto (hijas y fondos) es fijo: si algo es variable, la super también. Sin total
   * propio ni nada adentro, null.
   */
  kind: BudgetKind | null
}

/** Categoría suelta (sin super) con presupuesto propio, o fondo compartido fuera de una super. */
export type StandaloneRow = {
  budget: Budget
  spent: Spent
  /** Las categorías del fondo compartido (vacío si no es un fondo). */
  categories: ExpenseCategory[]
}

export type BudgetGroups = {
  groups: SuperGroup[]
  standalones: StandaloneRow[]
  totals: Spent & { budgeted: number }
}

/**
 * Deriva el modelo de vista de la pantalla de presupuestos a partir de los montos
 * que el usuario cargó. La regla que ordena todo: si una super tiene total propio, ese
 * total es la autoridad del grupo; las sub-metas de las hijas (y los fondos compartidos de
 * sus categorías) viven dentro de él y no se suman aparte. El gasto de una hija es parte del
 * gasto de la super, nunca de dos presupuestos a la vez.
 *
 * Los montos son los del mes (`monthAmount`, con lo que se movió entre partidas).
 */
export function buildBudgetGroups(
  budgets: Budget[],
  categories: ExpenseCategory[],
  superCategories: ExpenseSuperCategory[],
  spentByCategory: Map<number, Spent>,
): BudgetGroups {
  const categoryBudgetByCategoryId = new Map<number, Budget>()
  const superBudgetBySuperId = new Map<number, Budget>()
  for (const b of budgets) {
    if (b.categoryId != null) categoryBudgetByCategoryId.set(b.categoryId, b)
    else if (b.superCategoryId != null) superBudgetBySuperId.set(b.superCategoryId, b)
  }

  const superCategoryIds = new Set(superCategories.map(s => s.id))

  // Fondos compartidos: dentro de su super si todas sus categorías son de la misma; si no, sueltos.
  const poolsBySuperId = new Map<number, PoolRow[]>()
  const standalonePools: PoolRow[] = []
  const pooledCategoryIds = new Set<number>()
  for (const budget of budgets) {
    if (!budget.isPool) continue
    const poolCategories = categories.filter(c => budget.categoryIds.includes(c.id))
    const spent = emptySpent()
    for (const id of budget.categoryIds) {
      pooledCategoryIds.add(id)
      addSpent(spent, spentByCategory.get(id))
    }
    const row: PoolRow = { budget, spent, categories: poolCategories }
    const supers = new Set(poolCategories.map(c => c.superCategoryId))
    const [homeSuperId] = [...supers]
    if (supers.size === 1 && homeSuperId != null && superCategoryIds.has(homeSuperId)) {
      poolsBySuperId.set(homeSuperId, [...(poolsBySuperId.get(homeSuperId) ?? []), row])
    } else {
      standalonePools.push(row)
    }
  }

  const groups: SuperGroup[] = []

  for (const superCategory of superCategories) {
    const childCategories = categories.filter(c => c.superCategoryId === superCategory.id)

    const children: ChildRow[] = childCategories
      .filter(category => !pooledCategoryIds.has(category.id))
      .map(category => {
        const childBudget = categoryBudgetByCategoryId.get(category.id)
        return {
          category,
          spent: spentByCategory.get(category.id) ?? emptySpent(),
          budgetAmount: childBudget?.monthAmount ?? null,
          budgetId: childBudget?.id ?? null,
          budget: childBudget ?? null,
        }
      })
    const pools = poolsBySuperId.get(superCategory.id) ?? []

    const ownBudget = superBudgetBySuperId.get(superCategory.id) ?? null
    const childBudgetSum =
      children.reduce((sum, c) => sum + (c.budgetAmount ?? 0), 0) +
      pools.reduce((sum, p) => sum + p.budget.monthAmount, 0)
    const hasAnyChildBudget = children.some(c => c.budgetAmount != null) || pools.length > 0

    // Filtrar: super sin total propio y sin hijas con monto no se muestra.
    if (!ownBudget && !hasAnyChildBudget) continue

    const spent = emptySpent()
    for (const category of childCategories) addSpent(spent, spentByCategory.get(category.id))

    const insideKinds = [
      ...children.flatMap(c => (c.budget ? [c.budget.kind] : [])),
      ...pools.map(p => p.budget.kind),
    ]
    const kind: BudgetKind | null = insideKinds.includes('Variable')
      ? 'Variable'
      : ownBudget?.kind ?? (insideKinds.length > 0 ? 'Fixed' : null)

    groups.push({
      superCategory,
      ownBudgetId: ownBudget?.id ?? null,
      ownBudget,
      effectiveTotal: ownBudget?.monthAmount ?? childBudgetSum,
      isDerived: !ownBudget,
      spent,
      children,
      pools,
      childBudgetSum,
      overWarning: ownBudget != null && childBudgetSum > ownBudget.monthAmount,
      kind,
    })
  }

  // Categorías sueltas: presupuestos de categoría cuya categoría no pertenece a ninguna super.
  const standalones: StandaloneRow[] = []
  for (const budget of budgets) {
    if (budget.categoryId == null) continue
    const category = categories.find(c => c.id === budget.categoryId)
    const belongsToSuper = category?.superCategoryId != null && superCategoryIds.has(category.superCategoryId)
    if (belongsToSuper) continue
    standalones.push({
      budget,
      spent: spentByCategory.get(budget.categoryId) ?? emptySpent(),
      categories: [],
    })
  }
  standalones.push(...standalonePools)

  // Totales del donut sin doble conteo: las sub-metas no inflan el total.
  const totals: Spent & { budgeted: number } = { total: 0, hasUnknown: false, budgeted: 0 }
  for (const group of groups) {
    totals.budgeted += group.effectiveTotal
    addSpent(totals, group.spent)
  }
  for (const s of standalones) {
    totals.budgeted += s.budget.monthAmount
    addSpent(totals, s.spent)
  }

  return { groups, standalones, totals }
}
