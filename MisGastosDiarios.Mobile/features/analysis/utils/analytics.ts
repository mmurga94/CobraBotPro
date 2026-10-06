import type { Expense } from '@/features/expenses/types'

// Cálculos del tab Analizar: funciones puras sobre los gastos ya traídos del backend (sin React ni
// llamadas), así se pueden probar sueltas. Todo va en moneda local; las fechas son 'yyyy-mm-dd' y los
// meses 'yyyy-mm'. La aritmética de fechas es en UTC para no depender del huso horario del teléfono.

export const NO_CATEGORY_NAME = 'Sin categoría'
export const NO_CATEGORY_COLOR = '#6b7280'

export const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]
export const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const WEEKDAY_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

/** Gasto listo para analizar: en moneda local y con la fecha ya desarmada. */
export type AnalysisExpense = {
  date: string
  monthKey: string
  day: number
  /** 0 = lunes … 6 = domingo. */
  weekday: number
  amount: number
  description: string
  categoryId: number | null
  categoryName: string
  categoryColor: string
  categoryIcon?: string
}

// ---------- Fechas ----------

const DAY_MS = 86_400_000

export function toDayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS)
}

export function fromDayNumber(n: number): string {
  const d = new Date(n * DAY_MS)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

export function addDays(iso: string, days: number): string {
  return fromDayNumber(toDayNumber(iso) + days)
}

/** 0 = lunes … 6 = domingo (el 1/1/1970 fue jueves). */
export function weekdayOf(iso: string): number {
  return (((toDayNumber(iso) + 3) % 7) + 7) % 7
}

export function daysBetween(from: string, to: string): number {
  return toDayNumber(to) - toDayNumber(from) + 1
}

export function daysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

export function addMonths(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** Los `count` meses que terminan en `lastMonth`, del más viejo al más nuevo. */
export function monthRange(lastMonth: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addMonths(lastMonth, i - count + 1))
}

export function monthStart(monthKey: string): string {
  return `${monthKey}-01`
}

export function monthEnd(monthKey: string): string {
  return `${monthKey}-${String(daysInMonth(monthKey)).padStart(2, '0')}`
}

export function monthName(monthKey: string): string {
  return MONTH_NAMES[Number(monthKey.slice(5, 7)) - 1]
}

export function monthShort(monthKey: string): string {
  return MONTH_SHORT[Number(monthKey.slice(5, 7)) - 1]
}

/** "1 sep" */
export function shortDate(iso: string): string {
  return `${Number(iso.slice(8, 10))} ${monthShort(iso.slice(0, 7))}`
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// ---------- Datos ----------

/** Pasa los gastos a moneda local. Los de otra moneda sin tipo de cambio no se pueden sumar: se cuentan aparte. */
export function toAnalysisExpenses(expenses: Expense[], localCurrency: string): { items: AnalysisExpense[]; unknownCount: number } {
  const items: AnalysisExpense[] = []
  let unknownCount = 0
  for (const e of expenses) {
    const amount = e.currency === localCurrency ? e.amount : e.localCurrencyAmount
    if (amount == null) {
      unknownCount++
      continue
    }
    const date = e.date.slice(0, 10)
    items.push({
      date,
      monthKey: date.slice(0, 7),
      day: Number(date.slice(8, 10)),
      weekday: weekdayOf(date),
      amount,
      description: e.description.trim(),
      categoryId: e.categoryId ?? null,
      categoryName: e.categoryName ?? NO_CATEGORY_NAME,
      categoryColor: e.categoryColor ?? NO_CATEGORY_COLOR,
      categoryIcon: e.categoryIcon,
    })
  }
  return { items, unknownCount }
}

export function inRange(items: AnalysisExpense[], from: string, to: string): AnalysisExpense[] {
  return items.filter(e => e.date >= from && e.date <= to)
}

export function sum(items: { amount: number }[]): number {
  return items.reduce((s, e) => s + e.amount, 0)
}

/** Clave estable de la categoría de un gasto: 'cat:<id>' o 'none'. */
export function categoryKey(e: AnalysisExpense): string {
  return e.categoryId == null ? 'none' : `cat:${e.categoryId}`
}

/**
 * Qué gastos entran en el detalle: 'cat:<id>', 'super:<id>' (todas sus categorías) o 'none' (sin
 * categoría). `superCategoryIds` son las categorías de la super categoría.
 */
export function scopeFilter(key: string, superCategoryIds: number[] = []): (e: AnalysisExpense) => boolean {
  if (key === 'none') return e => e.categoryId == null
  const [kind, raw] = key.split(':')
  const id = Number(raw)
  if (kind === 'super') {
    const ids = new Set(superCategoryIds)
    return e => e.categoryId != null && ids.has(e.categoryId)
  }
  return e => e.categoryId === id
}

export function monthlyTotals(items: AnalysisExpense[], months: string[]): number[] {
  const index = new Map(months.map((m, i) => [m, i]))
  const totals = months.map(() => 0)
  for (const e of items) {
    const i = index.get(e.monthKey)
    if (i !== undefined) totals[i] += e.amount
  }
  return totals
}

/** Total por clave (p. ej. por nombre de categoría) de los gastos de un rango. */
export function totalsByKey(items: AnalysisExpense[], from: string, to: string, keyOf: (e: AnalysisExpense) => string | null): Map<string, number> {
  const totals = new Map<string, number>()
  for (const e of inRange(items, from, to)) {
    const key = keyOf(e)
    if (key != null) totals.set(key, (totals.get(key) ?? 0) + e.amount)
  }
  return totals
}

/** Variación relativa; null si no hay base con qué comparar. */
export function change(current: number, previous: number): number | null {
  return previous > 0 ? (current - previous) / previous : null
}

export type ComparisonRanges = {
  current: [string, string]
  previous: [string, string]
  /** El período está en curso: los dos rangos se cortaron al mismo punto (hoy). */
  partial: boolean
}

/**
 * Con qué se compara el mes o la semana que se está mirando: el anterior del mismo tipo. Si está en
 * curso, los dos se cortan al mismo punto, para no comparar un mes a medias contra uno entero.
 * null para un día suelto o un período a medida (no tienen un "anterior" claro).
 */
export function comparisonRanges(period: string, start: string, end: string, today: string): ComparisonRanges | null {
  const ongoing = start <= today && today <= end
  if (period === 'month') {
    const previousMonth = addMonths(start.slice(0, 7), -1)
    if (!ongoing) return { current: [start, end], previous: [monthStart(previousMonth), monthEnd(previousMonth)], partial: false }
    const day = Math.min(Number(today.slice(8, 10)), daysInMonth(previousMonth))
    return {
      current: [start, today],
      previous: [monthStart(previousMonth), `${previousMonth}-${String(day).padStart(2, '0')}`],
      partial: true,
    }
  }
  if (period === 'week') {
    const last = ongoing ? today : end
    return { current: [start, last], previous: [addDays(start, -7), addDays(last, -7)], partial: ongoing }
  }
  return null
}

export function average(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((s, v) => s + v, 0) / values.length
}

// ---------- Mes en curso ----------

/**
 * Lo que va del mes contra lo que llevaba el mes anterior el mismo día. Compara al mismo punto del mes
 * (no el mes entero), porque el mes en curso está incompleto.
 */
export function paceVsPreviousMonth(items: AnalysisExpense[], today: string) {
  const month = today.slice(0, 7)
  const previousMonth = addMonths(month, -1)
  const day = Number(today.slice(8, 10))
  const previousCutoff = Math.min(day, daysInMonth(previousMonth))
  let current = 0
  let previous = 0
  for (const e of items) {
    if (e.monthKey === month && e.day <= day) current += e.amount
    else if (e.monthKey === previousMonth && e.day <= previousCutoff) previous += e.amount
  }
  return { day, previousMonth, current, previous, change: change(current, previous) }
}

/**
 * Cierre estimado del mes en curso: lo que va hasta hoy más lo que se suele gastar en los días que
 * faltan (lo de esos mismos días en los últimos meses con gastos). No proyecta el ritmo diario: un
 * gasto fijo de principio de mes, como el alquiler, se multiplicaría. null sin meses para comparar.
 */
export function projectMonthEnd(items: AnalysisExpense[], today: string, lookback = 3): number | null {
  const month = today.slice(0, 7)
  const day = Number(today.slice(8, 10))
  const days = daysInMonth(month)
  const spent = sum(items.filter(e => e.monthKey === month && e.day <= day))

  const rests: number[] = []
  for (let i = 1; i <= lookback; i++) {
    const m = addMonths(month, -i)
    const inMonth = items.filter(e => e.monthKey === m)
    const total = sum(inMonth)
    // Un mes sin registros no dice cuánto se gasta: es que no se usó la app.
    if (total === 0) continue
    const mDays = daysInMonth(m)
    const remaining = mDays - day
    rests.push(remaining > 0
      ? sum(inMonth.filter(e => e.day > day)) * (days - day) / remaining
      : total / mDays * (days - day))
  }
  if (rests.length === 0) return null
  return spent + average(rests)
}

// ---------- Hábitos ----------

/**
 * Tope de un gasto "grande y aislado" (alquiler, una compra fuerte): el 20 % de un mes típico. Esos
 * gastos se dejan fuera de los promedios por día, porque mueven el del día en que caen y no son un
 * hábito. null si no hay meses con gastos para saber qué es un mes típico.
 */
export function largeExpenseThreshold(monthTotals: number[]): number | null {
  const withSpending = monthTotals.filter(t => t > 0)
  return withSpending.length === 0 ? null : 0.2 * average(withSpending)
}

export function withoutLarge(items: AnalysisExpense[], threshold: number | null) {
  if (threshold == null) return { kept: items, large: [] as AnalysisExpense[] }
  const kept: AnalysisExpense[] = []
  const large: AnalysisExpense[] = []
  for (const e of items) (e.amount >= threshold ? large : kept).push(e)
  return { kept, large }
}

export type WeekStats = {
  /** Lunes … domingo: total, cuántos de esos días hubo en el período y promedio por día. */
  perWeekday: { total: number; days: number; average: number }[]
  weekdayAverage: number
  weekendAverage: number
}

/** Gasto promedio por día de la semana y entre semana contra fin de semana (sábado y domingo). */
export function weekStats(items: AnalysisExpense[], from: string, to: string): WeekStats {
  const days = new Array(7).fill(0)
  for (let n = toDayNumber(from); n <= toDayNumber(to); n++) days[(((n + 3) % 7) + 7) % 7]++
  const totals = new Array(7).fill(0)
  for (const e of inRange(items, from, to)) totals[e.weekday] += e.amount

  const perWeekday = totals.map((total, i) => ({ total, days: days[i], average: days[i] ? total / days[i] : 0 }))
  const weekdayDays = days.slice(0, 5).reduce((s, d) => s + d, 0)
  const weekendDays = days[5] + days[6]
  return {
    perWeekday,
    weekdayAverage: weekdayDays ? totals.slice(0, 5).reduce((s, t) => s + t, 0) / weekdayDays : 0,
    weekendAverage: weekendDays ? (totals[5] + totals[6]) / weekendDays : 0,
  }
}

/** Días con gasto por semana → texto. */
export function frequencyLabel(perWeek: number): string {
  if (perWeek >= 6) return 'todos los días'
  if (perWeek >= 4.5) return 'casi todos los días'
  if (perWeek >= 2.75) return 'interdiario'
  if (perWeek >= 1.75) return '2 veces por semana'
  if (perWeek >= 0.75) return '1 vez por semana'
  if (perWeek >= 0.35) return 'cada 2 semanas'
  if (perWeek >= 0.15) return '1 vez al mes'
  return 'de vez en cuando'
}

/** Con menos de una semana de datos, "interdiario" sería adivinar. */
export const MIN_DAYS_FOR_FREQUENCY = 7

export type CategoryFrequency = {
  key: string
  name: string
  color: string
  icon?: string
  /** Días distintos con al menos un gasto en la categoría. */
  activeDays: number
  windowDays: number
  count: number
  total: number
  perWeek: number
  /** null si el período es demasiado corto para decir cada cuánto. */
  label: string | null
  /** De los días con gasto, la parte que fue sábado o domingo. */
  weekendShare: number
  averageTicket: number
}

/** Cada cuánto se gasta en cada categoría: días con gasto en el período, de la más frecuente a la menos. */
export function categoryFrequencies(items: AnalysisExpense[], from: string, to: string): CategoryFrequency[] {
  const windowDays = daysBetween(from, to)
  const groups = new Map<string, AnalysisExpense[]>()
  for (const e of inRange(items, from, to)) {
    const key = categoryKey(e)
    const list = groups.get(key)
    if (list) list.push(e)
    else groups.set(key, [e])
  }

  return Array.from(groups.entries()).map(([key, list]) => {
    const dates = new Set(list.map(e => e.date))
    const weekendDays = Array.from(dates).filter(d => weekdayOf(d) >= 5).length
    const total = sum(list)
    const perWeek = dates.size / (windowDays / 7)
    return {
      key,
      name: list[0].categoryName,
      color: list[0].categoryColor,
      icon: list[0].categoryIcon,
      activeDays: dates.size,
      windowDays,
      count: list.length,
      total,
      perWeek,
      label: windowDays >= MIN_DAYS_FOR_FREQUENCY ? frequencyLabel(perWeek) : null,
      weekendShare: weekendDays / dates.size,
      averageTicket: total / list.length,
    }
  }).sort((a, b) => b.activeDays - a.activeDays || b.total - a.total)
}

/** Días del período (hasta `to`) en los que hubo gasto. */
export function activeDates(items: AnalysisExpense[], from: string, to: string): Set<string> {
  return new Set(inRange(items, from, to).map(e => e.date))
}

export type HeatCell = { date: string; amount: number; /** 0 sin gasto, 1–4 de menos a más; -1 fuera del período. */ level: number }

/**
 * Calendario de gasto por día, en columnas de semanas (lunes a domingo). Los niveles salen de los
 * cuartiles de los días con gasto: así un día de alquiler no deja todo el resto en el mismo color.
 */
export function dailyHeatmap(items: AnalysisExpense[], from: string, to: string) {
  const byDay = new Map<string, number>()
  for (const e of inRange(items, from, to)) byDay.set(e.date, (byDay.get(e.date) ?? 0) + e.amount)

  const amounts = Array.from(byDay.values()).filter(v => v > 0).sort((a, b) => a - b)
  const quantile = (q: number) => amounts.length ? amounts[Math.min(amounts.length - 1, Math.floor(q * amounts.length))] : 0
  const [q1, q2, q3] = [quantile(0.25), quantile(0.5), quantile(0.75)]
  const levelOf = (v: number) => v <= 0 ? 0 : v <= q1 ? 1 : v <= q2 ? 2 : v <= q3 ? 3 : 4

  const start = toDayNumber(from) - weekdayOf(from)
  const end = toDayNumber(to) + (6 - weekdayOf(to))
  const weeks: HeatCell[][] = []
  let noSpendDays = 0
  for (let n = start; n <= end; n += 7) {
    const week: HeatCell[] = []
    for (let i = 0; i < 7; i++) {
      const date = fromDayNumber(n + i)
      const inside = date >= from && date <= to
      const amount = inside ? byDay.get(date) ?? 0 : 0
      if (inside && amount === 0) noSpendDays++
      week.push({ date, amount, level: inside ? levelOf(amount) : -1 })
    }
    weeks.push(week)
  }
  return { weeks, noSpendDays }
}

/**
 * Promedio por mes de lo gastado del 1 al 15 y del 16 a fin de mes (quincenas: en muchos lados se
 * cobra en dos partes). Solo meses completos y con gastos; sin los gastos grandes y aislados.
 */
export function halfMonthSplit(items: AnalysisExpense[], months: string[]) {
  let first = 0
  let second = 0
  let counted = 0
  for (const m of months) {
    const inMonth = items.filter(e => e.monthKey === m)
    if (inMonth.length === 0) continue
    counted++
    for (const e of inMonth) {
      if (e.day <= 15) first += e.amount
      else second += e.amount
    }
  }
  if (counted === 0 || first + second === 0) return null
  return { first: first / counted, second: second / counted, firstShare: first / (first + second), months: counted }
}

export type DescriptionGroup = {
  description: string
  count: number
  total: number
  min: number
  max: number
  months: number
  categoryName: string
  categoryColor: string
  categoryIcon?: string
  lastDate: string
  /** Mismo monto (±5 %) una vez por mes: alquiler, suscripciones, cuotas. */
  fixedMonthly: boolean
}

/** Gastos agrupados por descripción (mismo comercio), sin distinguir mayúsculas ni espacios. */
export function descriptionGroups(items: AnalysisExpense[]): DescriptionGroup[] {
  const groups = new Map<string, AnalysisExpense[]>()
  for (const e of items) {
    const key = e.description.toLowerCase().replace(/\s+/g, ' ')
    if (!key) continue
    const list = groups.get(key)
    if (list) list.push(e)
    else groups.set(key, [e])
  }
  return Array.from(groups.values()).map(list => {
    const latest = list.reduce((a, e) => (e.date > a.date ? e : a))
    const amounts = list.map(e => e.amount)
    const min = Math.min(...amounts)
    const max = Math.max(...amounts)
    const months = new Set(list.map(e => e.monthKey)).size
    return {
      description: latest.description,
      count: list.length,
      total: sum(list),
      min,
      max,
      months,
      categoryName: latest.categoryName,
      categoryColor: latest.categoryColor,
      categoryIcon: latest.categoryIcon,
      lastDate: latest.date,
      fixedMonthly: months >= 2 && list.length <= months + 1 && max - min <= max * 0.05,
    }
  })
}

/**
 * Pagos fijos de los últimos `months` meses completos: mismo monto una vez por mes (alquiler,
 * suscripciones, cuotas) y que siguen vigentes (se cobraron el último mes). Se pierden de vista porque
 * no se eligen cada vez.
 */
export function fixedPayments(items: AnalysisExpense[], lastCompleteMonth: string, months = 3): DescriptionGroup[] {
  const first = addMonths(lastCompleteMonth, -(months - 1))
  return descriptionGroups(inRange(items, monthStart(first), monthEnd(lastCompleteMonth)))
    .filter(g => g.fixedMonthly && g.lastDate.slice(0, 7) === lastCompleteMonth)
    .sort((a, b) => b.max - a.max)
}

/** Lo que más se repite: mismo comercio al menos dos veces, de más veces a menos. */
export function repeatedExpenses(items: AnalysisExpense[], limit = 5): DescriptionGroup[] {
  return descriptionGroups(items)
    .filter(g => g.count > 1)
    .sort((a, b) => b.count - a.count || b.total - a.total)
    .slice(0, limit)
}

// ---------- Tendencias ----------

export type CategoryTrend = {
  key: string
  categoryId: number | null
  name: string
  color: string
  icon?: string
  series: number[]
  total: number
  /** Promedio de los meses completos del rango (el mes en curso no entra). */
  average: number
  lastComplete: number
  /** Último mes completo contra el promedio; null si no hay promedio. */
  change: number | null
}

/** Por categoría: la serie de los meses del rango y cómo le fue al último mes completo contra su promedio. */
export function categoryTrends(items: AnalysisExpense[], months: string[], currentMonth: string): CategoryTrend[] {
  const groups = new Map<string, AnalysisExpense[]>()
  const monthSet = new Set(months)
  for (const e of items) {
    if (!monthSet.has(e.monthKey)) continue
    const key = categoryKey(e)
    const list = groups.get(key)
    if (list) list.push(e)
    else groups.set(key, [e])
  }
  const complete = months.filter(m => m !== currentMonth)

  return Array.from(groups.entries()).map(([key, list]) => {
    const series = monthlyTotals(list, months)
    const completeSeries = monthlyTotals(list, complete)
    const avg = average(completeSeries)
    const lastComplete = completeSeries[completeSeries.length - 1] ?? 0
    return {
      key,
      categoryId: list[0].categoryId,
      name: list[0].categoryName,
      color: list[0].categoryColor,
      icon: list[0].categoryIcon,
      series,
      total: sum(list),
      average: avg,
      lastComplete,
      change: change(lastComplete, avg),
    }
  }).sort((a, b) => b.total - a.total)
}

// ---------- Insights ----------

export type InsightTone = 'good' | 'bad' | 'neutral'

export type Insight = {
  id: string
  kind: 'pace' | 'frequency' | 'weekend' | 'rise' | 'drop' | 'noSpend' | 'fixed'
  tone: InsightTone
  kicker: string
  title: string
  body: string
  /** Para abrir el detalle de la categoría. */
  categoryKey?: string
  categoryName?: string
  color?: string
  icon?: string
}

export type InsightInput = {
  items: AnalysisExpense[]
  today: string
  money: (amount: number) => string
}

const pct = (value: number) => `${Math.round(Math.abs(value) * 100)}%`
const times = (ratio: number) => `${ratio.toFixed(1)}×`

/**
 * Lo que se le muestra arriba del Resumen: pocas cosas concretas sobre cómo va el mes y los hábitos,
 * cada una con los números que la respaldan. Si no hay datos para algo, no se dice.
 */
export function buildInsights({ items, today, money }: InsightInput): Insight[] {
  const insights: Insight[] = []
  const month = today.slice(0, 7)
  const day = Number(today.slice(8, 10))
  const lastMonth = addMonths(month, -1)

  // Cómo va el mes contra el anterior al mismo día.
  const pace = paceVsPreviousMonth(items, today)
  if (day >= 3 && pace.change !== null) {
    const prevName = monthName(pace.previousMonth)
    const similar = Math.abs(pace.change) < 0.03
    insights.push({
      id: 'pace',
      kind: 'pace',
      tone: similar ? 'neutral' : pace.change < 0 ? 'good' : 'bad',
      kicker: 'Ritmo del mes',
      title: similar
        ? `Vas parecido a ${prevName}`
        : `Vas ${pct(pace.change)} por ${pace.change < 0 ? 'debajo' : 'encima'} de ${prevName}`,
      body: `Al día ${day} llevas ${money(pace.current)}; en ${prevName} a esta altura llevabas ${money(pace.previous)}.`,
    })
  }

  // Cada cuánto: del mes pasado si este recién empieza, si no de lo que va del mes.
  const useLastMonth = day < 10
  const refFrom = useLastMonth ? monthStart(lastMonth) : monthStart(month)
  const refTo = useLastMonth ? monthEnd(lastMonth) : today
  const refLabel = useLastMonth ? `En ${monthName(lastMonth)}` : 'Este mes'
  const frequent = categoryFrequencies(items, refFrom, refTo)
    .filter(f => f.key !== 'none' && f.label && f.perWeek >= 2.75 && f.activeDays >= 4)
    .slice(0, 2)
  for (const f of frequent) {
    insights.push({
      id: `frequency-${f.key}`,
      kind: 'frequency',
      tone: 'neutral',
      kicker: 'Frecuencia',
      title: `${f.name}: ${f.label}`,
      body: `${refLabel} gastaste ${f.activeDays} de ${f.windowDays} días, con un ticket promedio de ${money(f.averageTicket)}.`,
      categoryKey: f.key,
      categoryName: f.name,
      color: f.color,
      icon: f.icon,
    })
  }

  // Fin de semana contra entre semana, en los últimos 3 meses completos.
  const habitMonths = monthRange(lastMonth, 3)
  const habitFrom = monthStart(habitMonths[0])
  const habitTo = monthEnd(lastMonth)
  const threshold = largeExpenseThreshold(monthlyTotals(items, monthRange(lastMonth, 6)))
  const habitItems = withoutLarge(inRange(items, habitFrom, habitTo), threshold).kept
  if (activeDates(habitItems, habitFrom, habitTo).size >= 20) {
    const week = weekStats(habitItems, habitFrom, habitTo)
    if (week.weekdayAverage > 0 && week.weekendAverage > 0) {
      const ratio = week.weekendAverage / week.weekdayAverage
      if (ratio >= 1.25 || ratio <= 0.8) {
        const weekendMore = ratio >= 1.25
        insights.push({
          id: 'weekend',
          kind: 'weekend',
          tone: 'neutral',
          kicker: weekendMore ? 'Fin de semana' : 'Entre semana',
          title: weekendMore
            ? `El finde gastas ${times(ratio)} más por día`
            : `Entre semana gastas ${times(1 / ratio)} más por día`,
          body: `${money(week.weekendAverage)} por día sábado y domingo vs ${money(week.weekdayAverage)} de lunes a viernes, en los últimos 3 meses.`,
        })
      }
    }
  }

  // La categoría que más subió y la que más bajó: el mes pasado contra los 3 anteriores.
  const baseMonths = monthRange(addMonths(lastMonth, -1), 3)
  const typicalMonth = average(monthlyTotals(items, baseMonths).filter(t => t > 0))
  const moves = categoryTrends(items, [...baseMonths, lastMonth], month)
    .filter(t => t.key !== 'none')
    .map(t => {
      const base = average(t.series.slice(0, 3))
      return { t, base, diff: t.lastComplete - base, change: change(t.lastComplete, base) }
    })
    // Que el cambio pese: al menos 25 % y un 5 % de un mes típico (si no, una categoría chica salta).
    .filter(m => m.change !== null && Math.abs(m.change) >= 0.25 && Math.abs(m.diff) >= typicalMonth * 0.05)
  const rise = moves.filter(m => m.diff > 0).sort((a, b) => b.diff - a.diff)[0]
  const drop = moves.filter(m => m.diff < 0).sort((a, b) => a.diff - b.diff)[0]
  for (const m of [rise, drop]) {
    if (!m || m.change === null) continue
    const up = m.diff > 0
    insights.push({
      id: `${up ? 'rise' : 'drop'}-${m.t.key}`,
      kind: up ? 'rise' : 'drop',
      tone: up ? 'bad' : 'good',
      kicker: up ? 'Subió' : 'Bajó',
      title: `${m.t.name} ${up ? 'subió' : 'bajó'} ${pct(m.change)}`,
      body: `${money(m.t.lastComplete)} en ${monthName(lastMonth)} vs ${money(m.base)} de promedio en los 3 meses anteriores.`,
      categoryKey: m.t.key,
      categoryName: m.t.name,
      color: m.t.color,
      icon: m.t.icon,
    })
  }

  // Días sin gastar el mes pasado (solo si usó la app ese mes).
  const lastFrom = monthStart(lastMonth)
  const lastTo = monthEnd(lastMonth)
  const lastActive = activeDates(items, lastFrom, lastTo).size
  const noSpend = daysInMonth(lastMonth) - lastActive
  if (lastActive >= 10 && noSpend >= 3) {
    insights.push({
      id: 'no-spend',
      kind: 'noSpend',
      tone: 'good',
      kicker: 'Días sin gastos',
      title: `${noSpend} días sin gastar en ${monthName(lastMonth)}`,
      body: `De ${daysInMonth(lastMonth)} días, en ${lastActive} registraste algún gasto.`,
    })
  }

  // Pagos fijos (alquiler, suscripciones): suman todos los meses sin que se elijan cada vez.
  const fixed = fixedPayments(items, lastMonth)
  if (fixed.length >= 2) {
    const monthly = fixed.reduce((s, g) => s + g.total / g.count, 0)
    const names = fixed.slice(0, 3).map(g => g.description).join(', ')
    insights.push({
      id: 'fixed',
      kind: 'fixed',
      tone: 'neutral',
      kicker: 'Pagos fijos',
      title: `Tus pagos fijos suman ${money(monthly)} al mes`,
      body: `${fixed.length} gastos se repiten cada mes con el mismo monto: ${names}${fixed.length > 3 ? '…' : '.'}`,
    })
  }

  return insights
}
