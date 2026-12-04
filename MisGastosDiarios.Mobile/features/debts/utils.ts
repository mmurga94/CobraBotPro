import { formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { Debt } from './types'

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

/** La fecha local (yyyy-mm-dd) dentro de `days` días. */
export function inDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return toLocalIsoDate(date)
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
