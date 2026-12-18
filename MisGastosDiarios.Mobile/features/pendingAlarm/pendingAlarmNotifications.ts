import { Alert, Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import { pendingAlarmApi } from './api/pendingAlarmApi'

// iPhone sin alarma propia (antes de iOS 26 o sin permiso de alarmas): el servidor manda una notificación urgente
// (time-sensitive, pasa los modos de concentración) cada 10 minutos, con el botón "Apagar por hoy".

export const PENDING_ALARM_ACTION = 'pending-alarm'
export const ALARM_OFF_ACTION = 'alarmOff'
// Sin "-" ni ":" (ver pendingActions.ts).
const PENDING_ALARM_CATEGORY = 'pendingAlarm'

/** Se llama al cargar el bundle (index.ts), como los botones de los consumos. */
export function setupPendingAlarmNotifications() {
  if (Platform.OS !== 'ios') return
  // Abre la app un instante: el iPhone no corre la app en segundo plano para el botón con ella cerrada.
  void Notifications.setNotificationCategoryAsync(PENDING_ALARM_CATEGORY, [
    { identifier: ALARM_OFF_ACTION, buttonTitle: 'Apagar por hoy', options: { opensAppToForeground: true } },
  ])
}

export async function turnOffPendingAlarmToday(): Promise<void> {
  try {
    await pendingAlarmApi.turnOffToday()
    Alert.alert('Listo', 'Hoy ya no vuelve a sonar. Tus consumos siguen pendientes hasta que los registres.')
  } catch {
    Alert.alert('No se pudo apagar', 'Revisa tu conexión. Si sigue sonando, puedes apagarla desde la próxima.')
  }
}
