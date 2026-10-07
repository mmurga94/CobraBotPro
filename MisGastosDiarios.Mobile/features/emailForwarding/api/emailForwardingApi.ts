import { apiClient } from '@/lib/apiClient'

/** El correo con que Gmail pide confirmar el reenvío: el código que el usuario ingresa en Gmail. */
export type ForwardingConfirmation = {
  code: string | null
  /** Enlace del mismo correo que confirma sin escribir el código. */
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
  /** Presente mientras Gmail espera la confirmación con el código. */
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
