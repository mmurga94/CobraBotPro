// Bancos y billeteras cuyos avisos de consumo lee Cerdito: uno por cada plantilla de BankEmailParserService
// (backend). Al sumar una plantilla, se suma acá: la lista la muestran el onboarding (preguntas y plan), el
// paywall y "Sincronizar correo". Sus remitentes se suman también en la guía web para conectar Gmail
// (MisGastosDiarios.Landing/conectar-gmail.html).

export type CardType = 'debit' | 'credit'

export type SupportedSource = {
  id: string
  name: string
  /** Qué avisos se leen, para la lista de "Sincronizar correo". */
  detail: string
  /** Tarjetas del banco cuyos consumos se leen. Vacío en una billetera. */
  cards: CardType[]
}

export const SUPPORTED_SOURCES: SupportedSource[] = [
  { id: 'bcp', name: 'BCP', detail: 'Tarjetas de débito y crédito, y transferencias', cards: ['debit', 'credit'] },
  { id: 'interbank', name: 'Interbank', detail: 'Tarjetas de débito y crédito, Plin y pago de servicios', cards: ['debit', 'credit'] },
  { id: 'bbva', name: 'BBVA', detail: 'Tarjetas de débito y crédito', cards: ['debit', 'credit'] },
  { id: 'diners', name: 'Diners Club', detail: 'Tarjeta de crédito', cards: ['credit'] },
  { id: 'falabella', name: 'Banco Falabella', detail: 'Tarjeta de crédito CMR', cards: ['credit'] },
  { id: 'sip', name: 'Sip', detail: 'Tarjeta de crédito Sip', cards: ['credit'] },
  { id: 'yape', name: 'Yape', detail: 'Los yapeos que haces', cards: [] },
  { id: 'plin', name: 'Plin', detail: 'Los plines que haces desde Interbank', cards: [] },
]

/** Los bancos con tarjetas, sin las billeteras. */
export const CARD_BANKS = SUPPORTED_SOURCES.filter(s => s.cards.length > 0)

/** "BCP", "BCP y Yape", "BCP, BBVA y Yape". */
export function joinEs(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`
}
