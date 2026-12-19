import AsyncStorage from '@react-native-async-storage/async-storage'
import { Platform } from 'react-native'
import { PendingAlarm } from '@/modules/pending-alarm'
import { pendingAlarmApi, PendingAlarmSettings } from './api/pendingAlarmApi'

// La alarma del iPhone (AlarmKit, iOS 26). A diferencia de Android, no la decide el servidor: el iPhone no deja que
// una app pregunte nada justo antes de sonar. La app la programa todos los días a la hora elegida y:
// - si poco antes de esa hora (SKIP_WINDOW_MS) vio todo en cero, hoy no la programa y se lo dice al servidor, que
//   manda una notificación urgente a esa hora si después llegó algún consumo;
// - si sonó, y la app pasa a segundo plano con consumos pendientes, la vuelve a programar a los 10 minutos (hasta
//   la medianoche), salvo que hayan tocado "Apagar por hoy".

const DAILY_ID = '9551C05B-3B76-49A5-93F1-922ADBAC21BB'
// El día que se saltó queda fuera de la semanal: esta la cubre la semana siguiente, por si no se vuelve a abrir la app.
const NEXT_WEEK_ID = 'CE4E7893-57F4-4F69-B08D-7B1DC409FFD6'
const AGAIN_ID = 'CE190706-76B8-4639-87FE-CD5654D688A3'

// La alarma del iPhone tiene un título fijo: cuando suena, la app no puede contar los pendientes.
const TITLE = '🐷 Registra tus consumos en Cerdito'

const SKIP_WINDOW_MS = 2 * 60 * 60 * 1000
const AGAIN_AFTER_MS = 10 * 60 * 1000
const ALL_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7]

const SKIPPED_KEY = 'pendingAlarm.skippedReported'

function supported(): boolean {
  return Platform.OS === 'ios' && !!PendingAlarm
}

function alarmTimeOn(day: Date, time: string): Date {
  const [hour, minute] = time.split(':').map(Number)
  const at = new Date(day)
  at.setHours(hour, minute, 0, 0)
  return at
}

function localDay(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

/** El iPhone suena por su cuenta (y el servidor no le manda las notificaciones cada 10 minutos). */
export async function iosHasOwnAlarm(): Promise<boolean> {
  return supported() && (await PendingAlarm!.alarmAuthorization()) === 'authorized'
}

export async function cancelIosAlarms(): Promise<void> {
  if (!supported()) return
  await Promise.all([DAILY_ID, NEXT_WEEK_ID, AGAIN_ID].map(id => PendingAlarm!.cancelAlarm(id))).catch(() => {})
}

// Lo último programado en esta ejecución, para no reprogramar igual cada vez que se abre la app.
let scheduled: string | null = null

/**
 * Programa la alarma diaria según la configuración y los pendientes que se ven ahora (`pendingCount`, null si no se
 * pudo saber).
 */
export async function scheduleIosAlarm(settings: PendingAlarmSettings | null, pendingCount: number | null): Promise<void> {
  if (!supported()) return
  if (!settings?.enabled || !(await iosHasOwnAlarm())) {
    scheduled = null
    await cancelIosAlarms()
    return
  }

  const now = new Date()
  const alarmAt = alarmTimeOn(now, settings.time)
  const skipToday = pendingCount === 0 && alarmAt > now && alarmAt.getTime() - now.getTime() <= SKIP_WINDOW_MS
  const today = now.getDay() + 1
  const weekdays = skipToday ? ALL_WEEKDAYS.filter(day => day !== today) : ALL_WEEKDAYS

  const plan = `${settings.time}|${weekdays.join()}`
  if (plan !== scheduled) {
    const [hour, minute] = settings.time.split(':').map(Number)
    await PendingAlarm!.scheduleDailyAlarm(DAILY_ID, hour, minute, weekdays, TITLE)
    if (skipToday) {
      const nextWeek = new Date(alarmAt)
      nextWeek.setDate(nextWeek.getDate() + 7)
      await PendingAlarm!.scheduleAlarmAt(NEXT_WEEK_ID, nextWeek.getTime() / 1000, TITLE)
    } else {
      await PendingAlarm!.cancelAlarm(NEXT_WEEK_ID)
    }
    scheduled = plan
  }

  await reportSkipped(skipToday, now)
}

async function reportSkipped(skipped: boolean, now: Date) {
  const reported = await AsyncStorage.getItem(SKIPPED_KEY)
  const value = `${localDay(now)}:${skipped ? 1 : 0}`
  // Que no se saltó solo hace falta decirlo si hoy ya se había dicho que sí.
  if (reported === value || (!skipped && reported !== `${localDay(now)}:1`)) return
  try {
    await pendingAlarmApi.reportSkippedToday(skipped)
    await AsyncStorage.setItem(SKIPPED_KEY, value)
  } catch {
    // Se vuelve a intentar la próxima vez que se abra la app.
  }
}

/** Con la app al frente no hace falta que vuelva a sonar. */
export async function cancelIosAlarmAgain(): Promise<void> {
  if (supported()) await PendingAlarm!.cancelAlarm(AGAIN_ID).catch(() => {})
}

/** La app pasó a segundo plano: si ya sonó hoy y quedan pendientes, vuelve a sonar en 10 minutos. */
export async function scheduleIosAlarmAgain(settings: PendingAlarmSettings | null, pendingCount: number | null): Promise<void> {
  if (!supported() || !settings?.enabled || !pendingCount || settings.offToday) return

  const now = new Date()
  if (now < alarmTimeOn(now, settings.time)) return

  const turnedOffAt = PendingAlarm!.lastTurnedOffAt()
  if (turnedOffAt && localDay(new Date(turnedOffAt * 1000)) === localDay(now)) return

  const again = new Date(now.getTime() + AGAIN_AFTER_MS)
  if (localDay(again) !== localDay(now)) return

  if (await iosHasOwnAlarm()) await PendingAlarm!.scheduleAlarmAt(AGAIN_ID, again.getTime() / 1000, TITLE)
}
