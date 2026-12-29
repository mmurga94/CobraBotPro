import { useEffect } from 'react'
import { AppState, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import { suppressQuickAdd } from '@/features/expenses/quickAddLauncher'
import { pendingExpensesApi } from '@/features/pending/api/pendingExpensesApi'
import { subscribePendingChanged } from '@/features/pending/pendingStore'
import { withoutResolved } from '@/features/pending/resolvePending'
import { PendingAlarm } from '@/modules/pending-alarm'
import { PendingAlarmSettings } from './api/pendingAlarmApi'
import { cancelIosAlarmAgain, scheduleIosAlarm, scheduleIosAlarmAgain } from './iosAlarm'
import { getPendingAlarmSettings, refreshPendingAlarmSettings, subscribePendingAlarmSettings } from './pendingAlarmSettings'

/** La app se abrió con "Revisar" de la alarma y todavía no fue a /pending: el alta rápida del arranque no la tapa. */
export function hasPendingAlarmReview(): boolean {
  return PendingAlarm?.hasReviewRequest() ?? false
}

/**
 * La alarma de consumos pendientes con la app abierta:
 * - "Revisar" en la alarma → /pending;
 * - al volver a la app deja de sonar (Android) o se quita la que iba a volver a sonar (iPhone);
 * - mantiene al día la configuración (y la zona horaria del teléfono en el servidor);
 * - en el iPhone programa la alarma (ver iosAlarm.ts).
 */
export function usePendingAlarm(enabled: boolean) {
  const router = useRouter()

  useEffect(() => {
    if (!enabled || !PendingAlarm) return
    const alarm = PendingAlarm
    const ios = Platform.OS === 'ios'
    let settings: PendingAlarmSettings | null = null
    let pendingCount: number | null = null

    function openReview() {
      if (!alarm.consumeReviewRequest()) return
      suppressQuickAdd()
      router.push('/pending')
    }

    async function countPending() {
      if (!ios) return
      pendingCount = await pendingExpensesApi.getPending().then(p => withoutResolved(p).length, () => null)
      await scheduleIosAlarm(settings, pendingCount)
    }

    async function refresh() {
      settings = await getPendingAlarmSettings()
      settings = await refreshPendingAlarmSettings().catch(() => settings)
      await countPending()
    }

    function onActive() {
      openReview()
      if (ios) void cancelIosAlarmAgain()
      else alarm.stop()
      void refresh().catch(() => {})
    }

    onActive()
    const subscriptions = [
      AppState.addEventListener('change', state => {
        if (state === 'active') onActive()
        else if (state === 'background' && ios) void scheduleIosAlarmAgain(settings, pendingCount).catch(() => {})
      }),
      ...(ios ? [alarm.addListener('onReviewRequested', openReview)] : []),
    ]
    const unsubscribePending = subscribePendingChanged(() => void countPending().catch(() => {}))
    const unsubscribeSettings = subscribePendingAlarmSettings(next => {
      settings = next
      if (ios) void scheduleIosAlarm(next, pendingCount).catch(() => {})
    })

    return () => {
      subscriptions.forEach(subscription => subscription.remove())
      unsubscribePending()
      unsubscribeSettings()
    }
  }, [enabled, router])
}
