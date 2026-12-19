import { requireOptionalNativeModule } from 'expo'

// Módulo nativo de la alarma de consumos pendientes (ver features/pendingAlarm). Es opcional: una app armada antes
// de este módulo (o un build de desarrollo viejo) no lo tiene, y ahí la alarma no está.

export type AlarmAuthorization = 'unsupported' | 'notDetermined' | 'denied' | 'authorized'

type PendingAlarmNativeModule = {
  // Android
  ring(title: string, body: string, offUrl: string, offToken: string): void
  stop(): void
  canUseFullScreenIntent(): boolean
  openFullScreenIntentSettings(): void
  /** "Mostrar sobre otras apps": con el teléfono en uso, la alarma abre su pantalla encima (si no, solo aparece arriba). */
  canDrawOverlays(): boolean
  openOverlaySettings(): void

  // Android e iOS: tocaron "Revisar" en la alarma
  hasReviewRequest(): boolean
  consumeReviewRequest(): boolean

  // iOS (AlarmKit, iOS 26)
  alarmAuthorization(): Promise<AlarmAuthorization>
  requestAlarmAuthorization(): Promise<AlarmAuthorization>
  /** `weekdays`: 1 = domingo … 7 = sábado. */
  scheduleDailyAlarm(id: string, hour: number, minute: number, weekdays: number[], title: string): Promise<void>
  scheduleAlarmAt(id: string, epochSeconds: number, title: string): Promise<void>
  cancelAlarm(id: string): Promise<void>
  /** Segundos desde 1970 del último "Apagar por hoy", o null. */
  lastTurnedOffAt(): number | null
  addListener(event: 'onReviewRequested', listener: () => void): { remove(): void }
}

export const PendingAlarm = requireOptionalNativeModule<PendingAlarmNativeModule>('PendingAlarm')
