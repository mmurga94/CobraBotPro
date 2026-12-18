import AsyncStorage from '@react-native-async-storage/async-storage'
import { onClearPersistedCaches } from '@/lib/persistedCache'
import { pendingAlarmApi, PendingAlarmSettings } from './api/pendingAlarmApi'
import { cancelIosAlarms } from './iosAlarm'

// La configuración de la alarma, guardada también en el teléfono: el iPhone programa su alarma con ella aunque no
// haya conexión al abrir la app.

const STORAGE_KEY = 'pendingAlarm.settings'

let current: PendingAlarmSettings | null = null
const listeners = new Set<(settings: PendingAlarmSettings) => void>()

export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Lima'
}

export async function getPendingAlarmSettings(): Promise<PendingAlarmSettings | null> {
  if (current) return current
  const stored = await AsyncStorage.getItem(STORAGE_KEY)
  current = stored ? JSON.parse(stored) : null
  return current
}

/** La del servidor. Si el teléfono cambió de zona horaria (viajó), se la actualiza para que suene a su hora. */
export async function refreshPendingAlarmSettings(): Promise<PendingAlarmSettings> {
  let settings = await pendingAlarmApi.get()
  const timeZone = deviceTimeZone()
  if (settings.enabled && settings.timeZone !== timeZone) {
    await pendingAlarmApi.update({ enabled: true, time: settings.time, timeZone })
    settings = { ...settings, timeZone }
  }
  await store(settings)
  return settings
}

export async function updatePendingAlarmSettings(change: { enabled: boolean; time: string }): Promise<PendingAlarmSettings> {
  const timeZone = deviceTimeZone()
  await pendingAlarmApi.update({ ...change, timeZone })
  const previous = await getPendingAlarmSettings()
  // Activarla de nuevo vale también para hoy (el servidor olvida el "Apagar por hoy").
  const offToday = change.enabled && previous?.enabled ? previous.offToday : false
  const settings = { ...change, timeZone, offToday }
  await store(settings)
  return settings
}

export function subscribePendingAlarmSettings(listener: (settings: PendingAlarmSettings) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

async function store(settings: PendingAlarmSettings) {
  current = settings
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  listeners.forEach(listener => listener(settings))
}

// Al cerrar sesión: el iPhone no puede seguir sonando por la cuenta que salió.
onClearPersistedCaches(() => {
  current = null
  void AsyncStorage.removeItem(STORAGE_KEY)
  void cancelIosAlarms()
})
