// Respuestas de /expense-analysis. Los cálculos los hace el backend (SpendingAnalysis.cs); la app solo
// los muestra. Montos en moneda local; fechas 'yyyy-mm-dd' (un mes es su día 1).

export type Pace = { day: number; previousMonth: string; current: number; previous: number; change: number | null }

/** total null: el mes es anterior al primer gasto registrado (no es que no gastó). */
export type MonthBar = { month: string; total: number | null; change: number | null; isCurrent: boolean }

export type MonthTotal = { month: string; total: number }

export type CategoryTrend = {
  key: string
  categoryId: number | null
  name: string
  color: string
  icon: string | null
  series: number[]
  total: number
  /** Promedio de los meses completos del rango. */
  average: number
  lastComplete: number
  change: number | null
}

export type TrendsRange = {
  months: number
  bars: MonthBar[]
  average: number | null
  highest: MonthTotal | null
  lowest: MonthTotal | null
  categories: CategoryTrend[]
}

export type WeekdayStat = { total: number; days: number; average: number }

/** perWeekday: lunes … domingo. */
export type WeekStats = { perWeekday: WeekdayStat[]; weekdayAverage: number; weekendAverage: number }

/** level: 0 sin gasto, 1–4 de menos a más; -1 fuera del período. */
export type HeatCell = { date: string; amount: number; level: number }

export type Heatmap = { weeks: HeatCell[][]; noSpendDays: number }

export type CategoryFrequency = {
  key: string
  name: string
  color: string
  icon: string | null
  activeDays: number
  windowDays: number
  count: number
  total: number
  perWeek: number
  /** "interdiario", "1 vez por semana"…; null con menos de una semana de datos. */
  label: string | null
  weekendShare: number
  averageTicket: number
}

export type HalfMonth = { first: number; second: number; firstShare: number; months: number }

export type DescriptionGroup = {
  description: string
  count: number
  total: number
  min: number
  max: number
  months: number
  categoryName: string
  categoryColor: string
  categoryIcon: string | null
  lastDate: string
  fixedMonthly: boolean
}

export type HabitsPeriod = 'CurrentMonth' | 'LastMonth' | 'ThreeMonths' | 'SixMonths'

export type LargeExpenses = { threshold: number; count: number; largest: string }

export type HabitsRange = {
  period: HabitsPeriod
  from: string
  to: string
  days: number
  expenseCount: number
  /** Sin los gastos grandes y aislados (large). */
  week: WeekStats
  large: LargeExpenses | null
  heatmap: Heatmap
  frequencies: CategoryFrequency[]
  halfMonth: HalfMonth | null
  repeated: DescriptionGroup[]
}

export type InsightKind = 'Pace' | 'Frequency' | 'Weekend' | 'Rise' | 'Drop' | 'NoSpend' | 'Fixed'

export type Insight = {
  id: string
  kind: InsightKind
  tone: 'Good' | 'Bad' | 'Neutral'
  kicker: string
  title: string
  body: string
  categoryKey: string | null
  categoryName: string | null
  color: string | null
  icon: string | null
}

/** GET /expense-analysis: tendencias, hábitos de cada rango, insights y pagos fijos. */
export type ExpenseAnalysis = {
  today: string
  /** Gastos en otra moneda sin tipo de cambio: no entran en ninguna cuenta. */
  unknownCount: number
  pace: Pace
  projection: number | null
  insights: Insight[]
  trends: TrendsRange[]
  habits: HabitsRange[]
  fixedPayments: DescriptionGroup[]
}

export type ComparisonRanges = { currentFrom: string; currentTo: string; previousFrom: string; previousTo: string; partial: boolean }

/** key: 'cat:<id>', 'none' o 'super:<id>'. */
export type GroupComparison = { key: string; current: number; previous: number; change: number | null; isNew: boolean }

/** GET /expense-analysis/comparison: el mes o la semana del Resumen contra el anterior. */
export type SpendingComparison = {
  ranges: ComparisonRanges
  current: number
  previous: number
  change: number | null
  isNew: boolean
  groups: GroupComparison[]
  projection: number | null
  monthlyAverage: number | null
}

export type BiggestExpense = { description: string; date: string; amount: number }

export type CategoryRange = {
  months: number
  bars: MonthBar[]
  average: number | null
  /** Parte de todo lo gastado en el rango, de 0 a 1. */
  share: number
  /** Puesto entre las categorías; 0 en una super categoría. */
  rank: number
  week: WeekStats | null
  /** 0 = lunes … 6 = domingo. */
  priciestWeekday: number | null
  places: DescriptionGroup[]
  biggest: BiggestExpense | null
}

export type StripDay = { date: string; active: boolean; weekend: boolean }

export type CategoryHabits = {
  referenceMonth: string
  usesLastMonth: boolean
  activeDays: number
  windowDays: number
  label: string | null
  otherActiveDays: number
  otherDays: number
  otherLabel: string | null
  count: number
  total: number
  strip: StripDay[]
}

/** GET /expense-analysis/category?key=: el detalle de una categoría, super categoría o 'none'. */
export type CategoryAnalysis = {
  key: string
  name: string
  color: string
  icon: string | null
  subtitle: string
  pace: Pace
  projection: number | null
  ranges: CategoryRange[]
  habits: CategoryHabits
}
