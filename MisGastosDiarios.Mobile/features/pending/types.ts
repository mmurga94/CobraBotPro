export type PendingExpense = {
  id: number
  description: string
  amount: number
  date: string
  /** La hora de la operación ("14:32:00"), si el correo la dice. */
  time?: string | null
  /** Si el backend guardó el correo: se ve con "Ver correo". */
  hasEmail?: boolean
  currency: string
  detail?: string
  isDuplicate: boolean
  source: string
  suggestedCategoryId?: number
  suggestedCategoryName?: string
  suggestedCategoryColor?: string
  suggestedCategoryIcon?: string
  /** La tarjeta o billetera que dice el correo. */
  paymentMethodId?: number
}

export type ConfirmPendingExpenseDto = {
  categoryId?: number
  tagIds?: number[]
  amount?: number
  description?: string
  date?: string
  detail?: string
  /** Sin definir: queda el que vino en el correo. 0: el usuario lo quitó. */
  paymentMethodId?: number
}

/** El correo del que salió un consumo, para verlo tal cual: el HTML si lo tiene; si no, el texto. */
export type PendingExpenseEmail = {
  from: string
  subject: string
  receivedAt: string
  html?: string | null
  text: string
}
