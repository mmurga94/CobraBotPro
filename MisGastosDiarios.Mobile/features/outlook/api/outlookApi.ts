import { apiClient } from '@/lib/apiClient'

/** Adonde redirige el backend al terminar el permiso de Microsoft (Microsoft:MobileDeepLink en la API). */
export const OUTLOOK_REDIRECT_URL = 'misgastosdiariosmobile://outlook-connected'

export type OutlookConnectionStatus = {
  connected: boolean
  emailAddress: string | null
  /** Microsoft dejó de aceptar el permiso (lo quitó el usuario, o venció): hay que volver a conectar. */
  needsReconnect: boolean
  connectedAt: string | null
}

export const outlookApi = {
  getStatus: (): Promise<OutlookConnectionStatus> =>
    apiClient.get('/outlook/status'),
  /** URL de Microsoft donde el usuario da el permiso. Al terminar, el backend redirige al deep link de la app. */
  startConnection: (): Promise<{ consentUrl: string }> =>
    apiClient.post('/outlook/connect/start', {}),
  disconnect: (): Promise<void> =>
    apiClient.delete('/outlook/connect'),
  /** Catch-up por si se perdió alguna notificación de Microsoft. Devuelve cuántos pendientes creó. */
  sync: (): Promise<{ created: number }> =>
    apiClient.post('/outlook/sync', {}),
}
