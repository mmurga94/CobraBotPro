/** Persona que te debe plata. `totalDebt`: lo que todavía te debe (la suma de los saldos de sus deudas). */
export type Debtor = {
  id: number
  name: string
  phone: string | null
  totalDebt: number
}

/**
 * Una deuda (en el backend, "cuenta por cobrar"). Los montos no tienen moneda: se muestran en la moneda
 * local, como los ingresos.
 */
export type Debt = {
  id: number
  debtorId: number
  debtorName: string
  description: string
  amount: number
  amountPaid: number
  balance: number
  /** ISO (UTC). */
  createdAt: string
  /** yyyy-mm-dd; null si no tiene fecha de pago. */
  dueDate: string | null
  paid: boolean
}

/** Cuánto de un pago fue a cada deuda. */
export type PaymentApplication = {
  debtId: number
  debtDescription: string
  amount: number
}

/**
 * Un pago que te hizo un deudor. 'Cascade': se repartió solo entre sus deudas, primero las que vencen antes;
 * 'Direct': fue a una deuda elegida.
 */
export type Payment = {
  id: number
  amount: number
  /** ISO (UTC): lo pone el backend al registrarlo (no se elige la fecha). */
  date: string
  type: 'Cascade' | 'Direct'
  description: string | null
  applications: PaymentApplication[]
}

export type SaveDebtorDto = {
  name: string
  phone: string | null
}

export type SaveDebtDto = {
  description: string
  amount: number
  /** yyyy-mm-dd o null. */
  dueDate: string | null
}
