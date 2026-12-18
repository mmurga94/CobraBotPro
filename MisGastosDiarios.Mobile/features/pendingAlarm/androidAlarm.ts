import { AppState } from 'react-native'
import { supabase } from '@/lib/supabase'
import { PendingAlarm } from '@/modules/pending-alarm'
import { PENDING_ALARM_OFF_URL } from './api/pendingAlarmApi'

/** La push de datos con la que el servidor hace sonar la alarma en Android (ver PendingAlarmNotifier.kt). */
export type PendingAlarmPush = { action?: string; title?: string; body?: string; offToken?: string }

/**
 * Llegó la push de la alarma (tarea de fondo de pendingActions.ts, también con la app cerrada). Con Cerdito al frente
 * no suena: el usuario ya está en la app, y si sigue con pendientes el servidor vuelve a los 10 minutos.
 */
export async function ringPendingAlarm(push: PendingAlarmPush): Promise<void> {
  if (!PendingAlarm || AppState.currentState === 'active' || !push.title || !push.offToken) return
  // El teléfono sigue registrado después de cerrar sesión: no suena por una cuenta que ya no está.
  const { data } = await supabase.auth.getSession()
  if (!data.session) return
  PendingAlarm.ring(push.title, push.body ?? '', PENDING_ALARM_OFF_URL, push.offToken)
}
