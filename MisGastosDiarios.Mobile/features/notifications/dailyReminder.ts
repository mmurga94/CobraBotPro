import AsyncStorage from '@react-native-async-storage/async-storage'
import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'

// Hasta la versión 1.2.0 había un recordatorio diario LOCAL a las 22:00 ("¿Ya anotaste tus gastos de hoy?"). Ya
// no existe, pero la notificación quedó programada en los teléfonos que lo tenían, y la dispara el sistema
// aunque la app no la vuelva a programar: hay que cancelarla.

const REMINDER_BODY = '¿Ya anotaste tus gastos de hoy?'
const ANDROID_CHANNEL_ID = 'daily-reminder'
const ENABLED_KEY = 'notifications:dailyReminderEnabled'

/** Cancela el recordatorio que haya quedado programado y borra su canal y su preferencia. Best-effort. */
export async function removeDailyReminder(): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync()
    await Promise.all(scheduled
      .filter(n => n.content.body === REMINDER_BODY)
      .map(n => Notifications.cancelScheduledNotificationAsync(n.identifier)))
    if (Platform.OS === 'android') await Notifications.deleteNotificationChannelAsync(ANDROID_CHANNEL_ID)
    await AsyncStorage.removeItem(ENABLED_KEY)
  } catch (e) {
    console.warn('[notifications] removeDailyReminder falló', e)
  }
}
