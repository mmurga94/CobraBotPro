import { apiClient } from '@/lib/apiClient'

/** El correo con que Gmail pide confirmar el reenvío. */
export type ForwardingConfirmation = {
  /** Gmail ya no tiene dónde escribirlo: sirve solo si el correo llegó sin enlace. */
  code: string | null
  /** Enlace que confirma el reenvío: lo que abre la app. */
  url: string | null
  /** La cuenta de Gmail que pidió reenviar. */
  requestedBy: string | null
  receivedAt: string
}

export type EmailForwarding = {
  /** Dirección a la que el usuario reenvía los correos de su banco. */
  address: string
  /** Lo que va en el campo "De" del filtro de Gmail: los remitentes de los bancos soportados. */
  senderFilter: string
  lastEmailReceivedAt: string | null
  /** Presente mientras Gmail espera que el usuario confirme el reenvío. */
  pendingConfirmation: ForwardingConfirmation | null
}

export const emailForwardingApi = {
  /** La primera vez crea la dirección. */
  get: (): Promise<EmailForwarding> =>
    apiClient.get('/email-forwarding'),
  /** Cambia la dirección: la anterior deja de recibir correos. */
  regenerate: (): Promise<EmailForwarding> =>
    apiClient.post('/email-forwarding/regenerate', {}),
}
