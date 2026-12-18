import { apiClient } from '@/lib/apiClient'

export type PendingAlarmSettings = {
  enabled: boolean
  /** "HH:mm", hora del teléfono. */
  time: string
  /** Zona horaria del teléfono (IANA): el servidor cuenta la hora y el día con ella. */
  timeZone: string
  /** Tocó "Apagar por hoy": hoy ya no suena. */
  offToday: boolean
}

export const pendingAlarmApi = {
  get: () => apiClient.get<PendingAlarmSettings>('/pending-alarm'),
  update: (settings: Pick<PendingAlarmSettings, 'enabled' | 'time' | 'timeZone'>): Promise<void> =>
    apiClient.put('/pending-alarm', settings),
  turnOffToday: (): Promise<void> => apiClient.post('/pending-alarm/off-today', {}),
  /** iPhone con alarma propia: hoy no la programó porque poco antes vio todo en cero (si llega algo, avisa el servidor). */
  reportSkippedToday: (skipped: boolean): Promise<void> => apiClient.put('/pending-alarm/skipped-today', { skipped }),
}

/** "Apagar por hoy" en la alarma de Android, sin abrir la app ni sesión: lo llama el módulo nativo con el token de la push. */
export const PENDING_ALARM_OFF_URL = `${process.env.EXPO_PUBLIC_API_BASE_URL ?? ''}/pending-alarm/off-today/by-token`
