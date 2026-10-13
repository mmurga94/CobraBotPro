import { CARD_BANKS, joinEs } from '@/constants/supportedSources'
import { OnboardingGoal } from './onboardingStorage'

// Preguntas del onboarding: todas de selección múltiple, salvo la moneda. Las respuestas arman
// "Tu plan" y el texto de las demos y del paywall.

export type Option<T extends string = string> = { id: T; label: string }

// En orden de prioridad: la primera elegida decide el copy de "Tu mes" y del paywall.
export const GOALS: Option<OnboardingGoal>[] = [
  { id: 'auto', label: 'Dejar de anotar todo a mano' },
  { id: 'track', label: 'Saber a dónde se me va la plata' },
  { id: 'month', label: 'Llegar a fin de mes sin sustos' },
  { id: 'save', label: 'Por fin empezar a ahorrar' },
]

export const TODAY: Option[] = [
  { id: 'sheet', label: 'En Excel o una hoja de cálculo' },
  { id: 'notes', label: 'En una libreta o las notas del celular' },
  { id: 'app', label: 'Con otra app' },
  { id: 'none', label: 'No los llevo (o lo dejé)' },
]

export type PainId = 'forget' | 'small' | 'left' | 'tight'
export const PAINS: Option<PainId>[] = [
  { id: 'forget', label: 'Me olvido de anotar lo que gasto' },
  { id: 'small', label: 'Los gastos chiquitos se me van sin darme cuenta' },
  { id: 'left', label: 'No sé cuánto me queda del mes' },
  { id: 'tight', label: 'Llego justo a fin de mes' },
]

export type PaymentId = 'debit' | 'credit' | 'yape' | 'plin' | 'cash'
export const PAYMENTS: Option<PaymentId>[] = [
  { id: 'debit', label: 'Tarjeta de débito' },
  { id: 'credit', label: 'Tarjeta de crédito' },
  { id: 'yape', label: 'Yape' },
  { id: 'plin', label: 'Plin' },
  { id: 'cash', label: 'Efectivo' },
]

// Los bancos cuyos avisos lee Cerdito (constants/supportedSources). Yape y Plin van en los medios de pago.
export const BANKS: Option[] = [
  ...CARD_BANKS.map(b => ({ id: b.id, label: b.name })),
  { id: 'other', label: 'Otro banco' },
]

export const CURRENCIES: { code: string; label: string }[] = [
  { code: 'PEN', label: 'Sol peruano' },
  { code: 'USD', label: 'Dólar' },
  { code: 'MXN', label: 'Peso mexicano' },
  { code: 'COP', label: 'Peso colombiano' },
  { code: 'ARS', label: 'Peso argentino' },
  { code: 'CLP', label: 'Peso chileno' },
  { code: 'BOB', label: 'Boliviano' },
  { code: 'UYU', label: 'Peso uruguayo' },
  { code: 'PYG', label: 'Guaraní' },
  { code: 'GTQ', label: 'Quetzal' },
  { code: 'EUR', label: 'Euro' },
]

export function usesCard(payments: PaymentId[]): boolean {
  return payments.includes('debit') || payments.includes('credit')
}

/** Los bancos y billeteras elegidos cuyos avisos ya lee Cerdito, por nombre. */
export function supportedSources(banks: string[], payments: PaymentId[]): string[] {
  const names = BANKS.filter(b => b.id !== 'other' && banks.includes(b.id)).map(b => b.label)
  if (payments.includes('yape')) names.push('Yape')
  if (payments.includes('plin')) names.push('Plin')
  return names
}

/**
 * Nota de la pregunta de cómo paga cuando eligió tarjeta: de qué bancos lee Cerdito ese tipo de tarjeta
 * ("Cerdito ya lee los avisos de tarjetas de crédito de BCP, Interbank, BBVA y Diners Club.").
 */
export function cardNote(payments: PaymentId[]): string {
  const debit = payments.includes('debit')
  const credit = payments.includes('credit')
  const kind = debit && credit ? 'tarjetas' : debit ? 'tarjetas de débito' : 'tarjetas de crédito'
  const banks = CARD_BANKS.filter(b => b.cards.some(c => payments.includes(c))).map(b => b.name)
  return `Cerdito ya lee los avisos de ${kind} de ${joinEs(banks)}.`
}

export function primaryGoal(goals: OnboardingGoal[]): OnboardingGoal | null {
  return GOALS.find(g => goals.includes(g.id))?.id ?? null
}
