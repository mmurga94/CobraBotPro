import { Budget } from '@/features/budgets/api/budgetsApi'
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
  /** Sub-meta de la hija (monto de su presupuesto), o null si no tiene. */
  budgetAmount: number | null
  budgetId: number | null
}

/** Bloque de una super-categoría con su autoridad de presupuesto. */
export type SuperGroup = {
  superCategory: ExpenseSuperCategory
  ownBudgetId: number | null
  /** Total que manda en el grupo: total propio, o derivado de las sub-metas. */
  effectiveTotal: number
  /** El total fue derivado de las hijas (la super no tiene total propio). */
  isDerived: boolean
  /** Gasto de TODAS las hijas (tengan o no monto). */
  spent: Spent
  children: ChildRow[]
  /** Suma de las sub-metas de las hijas. */
  childBudgetSum: number
  /** Las sub-metas suman más que el total propio de la super. */
  overWarning: boolean
}

/** Categoría suelta (sin super) con presupuesto propio. */
export type StandaloneRow = {
  budget: Budget
  spent: Spent
}

export type BudgetGroups = {
  groups: SuperGroup[]
  standalones: StandaloneRow[]
  totals: Spent & { budgeted: number }
}

/**
 * Deriva el modelo de vista de la pantalla de presupuestos a partir de los montos
 * que el usuario cargó. La regla que ordena todo: si una super tiene total propio, ese
 * total es la autoridad del grupo; las sub-metas de las hijas viven dentro de él y no se
 * suman aparte. El gasto de una hija es parte del gasto de la super, nunca de dos
 * presupuestos a la vez.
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

  const groups: SuperGroup[] = []

  for (const superCategory of superCategories) {
    const childCategories = categories.filter(c => c.superCategoryId === superCategory.id)

    const children: ChildRow[] = childCategories.map(category => {
      const childBudget = categoryBudgetByCategoryId.get(category.id)
      return {
        category,
        spent: spentByCategory.get(category.id) ?? emptySpent(),
        budgetAmount: childBudget?.amount ?? null,
        budgetId: childBudget?.id ?? null,
      }
    })

    const ownBudget = superBudgetBySuperId.get(superCategory.id)
    const childBudgetSum = children.reduce((sum, c) => sum + (c.budgetAmount ?? 0), 0)
    const hasAnyChildBudget = children.some(c => c.budgetAmount != null)

    // Filtrar: super sin total propio y sin hijas con monto no se muestra.
    if (!ownBudget && !hasAnyChildBudget) continue

    const spent = emptySpent()
    for (const child of children) addSpent(spent, child.spent)

    groups.push({
      superCategory,
      ownBudgetId: ownBudget?.id ?? null,
      effectiveTotal: ownBudget?.amount ?? childBudgetSum,
      isDerived: !ownBudget,
      spent,
      children,
      childBudgetSum,
      overWarning: ownBudget != null && childBudgetSum > ownBudget.amount,
    })
  }

  // Categorías sueltas: presupuestos de categoría cuya categoría no pertenece a ninguna super.
  const superCategoryIds = new Set(superCategories.map(s => s.id))
  const standalones: StandaloneRow[] = []
  for (const budget of budgets) {
    if (budget.categoryId == null) continue
    const category = categories.find(c => c.id === budget.categoryId)
    const belongsToSuper = category?.superCategoryId != null && superCategoryIds.has(category.superCategoryId)
    if (belongsToSuper) continue
    standalones.push({
      budget,
      spent: spentByCategory.get(budget.categoryId) ?? emptySpent(),
    })
  }

  // Totales del donut sin doble conteo: las sub-metas no inflan el total.
  const totals: Spent & { budgeted: number } = { total: 0, hasUnknown: false, budgeted: 0 }
  for (const group of groups) {
    totals.budgeted += group.effectiveTotal
    addSpent(totals, group.spent)
  }
  for (const s of standalones) {
    totals.budgeted += s.budget.amount
    addSpent(totals, s.spent)
  }

  return { groups, standalones, totals }
}
