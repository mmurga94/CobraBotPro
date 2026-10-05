import AsyncStorage from '@react-native-async-storage/async-storage'
import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'

// Recordatorio diario LOCAL para anotar los gastos del día. Es una notificación programada en el
// dispositivo (la dispara el SO aunque la app esté cerrada): no usa backend ni push tokens.

const HOUR = 22 // 22:00 hora local
const MINUTE = 0
const ENABLED_KEY = 'notifications:dailyReminderEnabled'
const ANDROID_CHANNEL_ID = 'daily-reminder'

// Mostrar la notificación aunque la app esté en foreground. shouldSetBadge aplica a las push
// de consumos detectados, que sí traen badge; el recordatorio diario no manda ninguno.
// Las push silenciosas (sin título ni texto) no se muestran: son las de consumos en Android, y la app
// arma su propia notificación con botones (pendingActions.ts).
Notifications.setNotificationHandler({
  handleNotification: async notification => {
    const { title, body } = notification.request.content
    const visible = !!(title || body)
    return {
      shouldShowBanner: visible,
      shouldShowList: visible,
      shouldPlaySound: visible,
      shouldSetBadge: visible,
    }
  },
})

// Habilitado por defecto: el usuario pidió el recordatorio.
export async function isReminderEnabled(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(ENABLED_KEY)
  return raw === null ? true : raw === '1'
}

export async function setReminderEnabled(enabled: boolean): Promise<boolean> {
  await AsyncStorage.setItem(ENABLED_KEY, enabled ? '1' : '0')
  if (enabled) {
    return scheduleDailyReminder()
  }
  await cancelDailyReminder()
  return false
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Recordatorio diario',
    importance: Notifications.AndroidImportance.HIGH,
  })
}

async function hasPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync()
  if (current.granted) return true
  const requested = await Notifications.requestPermissionsAsync()
  return requested.granted
}

// Agenda (idempotente) la notificación diaria a las 22:00. Devuelve true si quedó programada.
// Como es la única notificación de la app, cancelamos todas antes de reprogramar para no duplicar.
export async function scheduleDailyReminder(): Promise<boolean> {
  if (!(await hasPermission())) return false

  await ensureAndroidChannel()
  await Notifications.cancelAllScheduledNotificationsAsync()
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🐷 Cerdito',
      body: '¿Ya anotaste tus gastos de hoy?',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: HOUR,
      minute: MINUTE,
      channelId: ANDROID_CHANNEL_ID,
    },
  })
  return true
}

export async function cancelDailyReminder(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync()
}

// Reconcilia el estado guardado con lo programado. Se llama al entrar a la app ya pagado.
// Best-effort: si algo falla (permiso denegado, etc.) no rompe la app.
export async function syncDailyReminder(): Promise<void> {
  try {
    if (await isReminderEnabled()) {
      await scheduleDailyReminder()
    } else {
      await cancelDailyReminder()
    }
  } catch (e) {
    console.warn('[notifications] syncDailyReminder falló', e)
  }
}
