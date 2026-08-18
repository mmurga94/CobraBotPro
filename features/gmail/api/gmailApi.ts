import { apiClient } from '@/lib/apiClient'

export type GmailConnectionStatus = {
  connected: boolean
  emailAddress?: string
  needsReconnect: boolean
  connectedAt?: string
}

export const gmailApi = {
  getStatus: (): Promise<GmailConnectionStatus> =>
    apiClient.get('/gmail/status'),
  startConnection: (): Promise<{ consentUrl: string }> =>
    apiClient.post('/gmail/connect/start', {}),
  disconnect: (): Promise<void> =>
    apiClient.delete('/gmail/connect'),
  /** Catch-up por si se perdió alguna notificación push. Devuelve cuántos pendientes creó. */
  sync: (): Promise<{ created: number }> =>
    apiClient.post('/gmail/sync', {}),
}
