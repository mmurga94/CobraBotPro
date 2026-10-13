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

export type PaymentId = 'debit' | 'credit' | 'yape' | 'cash'
export const PAYMENTS: Option<PaymentId>[] = [
  { id: 'debit', label: 'Tarjeta de débito' },
  { id: 'credit', label: 'Tarjeta de crédito' },
  { id: 'yape', label: 'Yape' },
  { id: 'cash', label: 'Efectivo' },
]

// Bancos cuyos correos lee el backend (las plantillas de BankEmailParserService). Yape va en los
// medios de pago. Al sumar una plantilla, sumar el banco acá.
export const BANKS: Option[] = [
  { id: 'bcp', label: 'BCP' },
  { id: 'interbank', label: 'Interbank' },
  { id: 'bbva', label: 'BBVA' },
  { id: 'diners', label: 'Diners Club' },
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
  return names
}

/** "BCP", "BCP y Yape", "BCP, BBVA y Yape". */
export function joinEs(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`
}

export function primaryGoal(goals: OnboardingGoal[]): OnboardingGoal | null {
  return GOALS.find(g => goals.includes(g.id))?.id ?? null
}
