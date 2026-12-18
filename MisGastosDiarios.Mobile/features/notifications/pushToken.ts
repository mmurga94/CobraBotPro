import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { apiClient } from '@/lib/apiClient'
import { iosHasOwnAlarm } from '@/features/pendingAlarm/iosAlarm'

// Token de Expo Push del dispositivo. A diferencia del recordatorio diario (que es local),
// esto lo necesita el backend para avisar cuando llega un consumo por correo.

const ANDROID_CHANNEL_ID = 'expenses'

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Consumos detectados',
    importance: Notifications.AndroidImportance.HIGH,
  })
}

async function hasPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync()
  if (current.granted) return true
  const requested = await Notifications.requestPermissionsAsync()
  return requested.granted
}

/**
 * Registra el dispositivo en el backend. Best-effort: en simulador o sin permisos simplemente
 * no hace nada, y la app sigue funcionando (el sync al abrir cubre los consumos perdidos).
 */
export async function registerPushToken(): Promise<void> {
  try {
    if (!(await hasPermission())) return

    await ensureAndroidChannel()

    const projectId = Constants.expoConfig?.extra?.eas?.projectId
    if (!projectId) {
      console.warn('[notifications] falta eas.projectId; no se puede obtener el push token')
      return
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId })

    await apiClient.post('/devices', {
      token,
      platform: Platform.OS === 'ios' ? 'Ios' : 'Android',
      // iPhone con la alarma de pendientes de AlarmKit: el servidor no le manda las notificaciones cada 10 minutos.
      hasOwnAlarm: await iosHasOwnAlarm(),
    })
  } catch (e) {
    console.warn('[notifications] registerPushToken falló', e)
  }
}
