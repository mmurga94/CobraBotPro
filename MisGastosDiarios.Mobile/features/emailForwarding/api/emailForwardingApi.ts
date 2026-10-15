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
  /** Cuándo el usuario abrió el enlace: el aviso se muestra plegado. */
  openedAt: string | null
}

export type EmailForwarding = {
  /** Dirección a la que el usuario reenvía los correos de su banco. */
  address: string
  /** Lo que va en el campo "De" del filtro de Gmail: los remitentes de los bancos soportados. */
  senderFilter: string
  lastEmailReceivedAt: string | null
  /** Presente desde que Gmail pide confirmar el reenvío hasta que llega el primer correo, que lo prueba. */
  pendingConfirmation: ForwardingConfirmation | null
}

export const emailForwardingApi = {
  /** La primera vez crea la dirección. */
  get: (): Promise<EmailForwarding> =>
    apiClient.get('/email-forwarding'),
  /** Cambia la dirección: la anterior deja de recibir correos. */
  regenerate: (): Promise<EmailForwarding> =>
    apiClient.post('/email-forwarding/regenerate', {}),
  /** El usuario abrió el enlace de confirmación: el aviso se pliega sin esperar al primer correo. */
  confirmationOpened: (): Promise<EmailForwarding> =>
    apiClient.post('/email-forwarding/confirmation-opened', {}),
  /** Le manda los pasos (la dirección y el enlace a la guía web) a su correo del login, desde Cerdito. */
  sendSetupSteps: (): Promise<void> =>
    apiClient.post('/email-forwarding/setup-steps', {}),
}
