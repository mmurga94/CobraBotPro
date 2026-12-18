import { formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { Debt, SplitTemplate } from './types'

/** "12,5" → 12.5; NaN si no es un número. */
export function parseAmount(value: string): number {
  return parseFloat(value.replace(',', '.'))
}

/** A centavos, para sumar y comparar montos sin errores de coma flotante. */
export function toCents(amount: number): number {
  return Math.round(amount * 100)
}

/** Redondeado a 2 decimales: el backend guarda los pagos con 2 y compara contra el saldo. */
export function roundMoney(amount: number): number {
  return toCents(amount) / 100
}

/** Días desde hoy hasta la fecha (yyyy-mm-dd), en el calendario local: negativo si ya pasó. */
export function daysUntil(date: string, today = new Date()): number {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number)
  const target = new Date(y, m - 1, d)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((target.getTime() - start.getTime()) / 86_400_000)
}

/** "1 deuda", "3 deudas". */
export function countDebts(count: number): string {
  return `${count} ${count === 1 ? 'deuda' : 'deudas'}`
}

/** La fecha local (yyyy-mm-dd) dentro de `days` días. */
export function inDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return toLocalIsoDate(date)
}

/** El último día del mes en curso (yyyy-mm-dd, local). */
export function endOfMonth(today = new Date()): string {
  return toLocalIsoDate(new Date(today.getFullYear(), today.getMonth() + 1, 0))
}

/**
 * Si la deuda entra en el filtro "vence hasta `limit`" (yyyy-mm-dd): lo vencido también entra, las sin fecha de
 * pago no. Es el mismo criterio del backend en el mensaje de WhatsApp (`dueDate`), así lo que se ve es lo que se
 * cobra.
 */
export function isDueBy(debt: Pick<Debt, 'dueDate'>, limit: string | null): boolean {
  if (!limit) return true
  return !!debt.dueDate && debt.dueDate.slice(0, 10) <= limit
}

const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** "hoy" o "31 dic" (con el año si no es el actual): para "Vence hasta el …". */
export function formatDueLimit(limit: string, today = new Date()): string {
  if (limit === toLocalIsoDate(today)) return 'hoy'
  const [y, m, d] = limit.split('-').map(Number)
  return `${d} ${MONTHS_SHORT[m - 1]}${y !== today.getFullYear() ? ` ${y}` : ''}`
}

/** "Vence hasta hoy" / "Vence hasta el 31 dic". */
export function dueLimitLabel(limit: string): string {
  const formatted = formatDueLimit(limit)
  return formatted === 'hoy' ? 'Vence hasta hoy' : `Vence hasta el ${formatted}`
}

/** Valida el `?dueDate=` de la ruta (yyyy-mm-dd); cualquier otra cosa es "sin filtro". */
export function parseDueLimit(value: string | undefined): string | null {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null
}

/** La fecha local (yyyy-mm-dd) de un instante ISO del backend (los pagos llegan en UTC). */
export function localDateOf(iso: string): string {
  return toLocalIsoDate(new Date(iso))
}

export type DueTone = 'paid' | 'overdue' | 'soon' | 'muted'

/** Siempre con el texto, no solo el color. */
export const TONE_COLORS: Record<DueTone, string> = {
  paid: '#4ade80',
  overdue: '#f87171',
  soon: '#fbbf24',
  muted: '#9ca3af',
}

export function isOverdue(debt: Pick<Debt, 'paid' | 'dueDate'>, today = new Date()): boolean {
  return !debt.paid && !!debt.dueDate && daysUntil(debt.dueDate, today) < 0
}

/** Cómo va una deuda: "Pagada", "Venció hace 3 días", "Vence mañana", "Vence el 12 diciembre 2026"… */
export function dueStatus(debt: Pick<Debt, 'paid' | 'dueDate'>, today = new Date()): { text: string; tone: DueTone } {
  if (debt.paid) return { text: 'Pagada', tone: 'paid' }
  if (!debt.dueDate) return { text: 'Sin fecha de pago', tone: 'muted' }
  const days = daysUntil(debt.dueDate, today)
  if (days < -1) return { text: `Venció hace ${-days} días`, tone: 'overdue' }
  if (days === -1) return { text: 'Venció ayer', tone: 'overdue' }
  if (days === 0) return { text: 'Vence hoy', tone: 'soon' }
  if (days === 1) return { text: 'Vence mañana', tone: 'soon' }
  if (days <= 7) return { text: `Vence en ${days} días`, tone: 'soon' }
  return { text: `Vence el ${formatLongDate(debt.dueDate)}`, tone: 'muted' }
}

function time(iso: string): number {
  return new Date(iso).getTime()
}

/**
 * Pendientes primero, de la que vence antes a la que vence después y las sin fecha al final (el mismo orden
 * con el que el backend reparte un pago); después las pagadas, de la más nueva a la más vieja.
 */
export function sortDebts(debts: Debt[]): Debt[] {
  return [...debts].sort((a, b) => {
    if (a.paid !== b.paid) return a.paid ? 1 : -1
    if (a.paid) return time(b.createdAt) - time(a.createdAt) || b.id - a.id
    const byDue = (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31')
    return byDue || time(a.createdAt) - time(b.createdAt) || a.id - b.id
  })
}

/** Totales de las deudas de un deudor (sumados en centavos). */
export function summarizeDebts(debts: Debt[], today = new Date()) {
  let total = 0
  let paid = 0
  let balance = 0
  let overdue = 0
  for (const debt of debts) {
    total += toCents(debt.amount)
    paid += toCents(debt.amountPaid)
    balance += toCents(debt.balance)
    if (isOverdue(debt, today)) overdue += toCents(debt.balance)
  }
  return { total: total / 100, paid: paid / 100, balance: balance / 100, overdue: overdue / 100 }
}

/** Iniciales para el círculo del deudor: "Juan Pérez" → "JP". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return words.slice(0, 2).map(word => Array.from(word)[0]?.toUpperCase() ?? '').join('') || '?'
}

// Errores que no le dicen nada al usuario: el servidor cayó, sin conexión, sin suscripción (lo maneja el
// apiClient)…
const GENERIC_ERRORS = new Set([
  'An unexpected error occurred.',
  'subscription_required',
  'Network request failed',
  'Failed to fetch',
  'Load failed',
])

/**
 * El mensaje del backend cuando es una de sus validaciones ("El monto del pago no puede exceder el saldo
 * actual"); si no, el genérico de la pantalla.
 */
export function errorMessage(e: unknown, fallback: string): string {
  const message = e instanceof Error ? e.message : ''
  return !message || message.startsWith('HTTP ') || GENERIC_ERRORS.has(message) ? fallback : message
}

/** "Juan", "Juan y Pedro", "Juan, Pedro y Ana". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`
}

/**
 * Reparte `totalCents` como la plantilla: con el mismo monto, tal cual; con otro, en la misma proporción (cada
 * persona redondeada a centavos y lo que sobra o falta, en tu parte). Sin `totalCents` (consumo en otra moneda),
 * los montos de la plantilla. En centavos.
 */
export function applySplitTemplate(
  template: Pick<SplitTemplate, 'myAmount' | 'parts'>,
  totalCents: number | null,
): { mineCents: number; parts: { debtorId: number; cents: number }[]; scaled: boolean } {
  const mine = toCents(template.myAmount)
  const parts = template.parts.map(p => ({ debtorId: p.debtorId, cents: toCents(p.amount) }))
  const templateTotal = mine + parts.reduce((sum, p) => sum + p.cents, 0)
  if (totalCents == null || templateTotal <= 0 || templateTotal === totalCents) {
    return { mineCents: mine, parts, scaled: false }
  }
  const scaledParts = parts.map(p => ({ debtorId: p.debtorId, cents: Math.round((p.cents * totalCents) / templateTotal) }))
  let mineCents = totalCents - scaledParts.reduce((sum, p) => sum + p.cents, 0)
  // Sin parte tuya, el redondeo puede dejar ±1 centavo: va a la última persona.
  if (mine === 0 && mineCents !== 0 && scaledParts.length > 0) {
    scaledParts[scaledParts.length - 1].cents += mineCents
    mineCents = 0
  }
  return { mineCents, parts: scaledParts, scaled: true }
}

/** `amount` en partes iguales entre `count` (en centavos); los centavos que sobran van a las primeras. */
export function splitEvenly(amountCents: number, count: number): number[] {
  if (count <= 0) return []
  const base = Math.floor(amountCents / count)
  const extra = amountCents - base * count
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0))
}

/** El mismo texto con otras mayúsculas o espacios: para reconocer el consumo de una plantilla. */
export function sameText(a: string | null | undefined, b: string | null | undefined): boolean {
  return !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase()
}
