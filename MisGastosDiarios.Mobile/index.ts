// Entry propio (en vez de "expo-router/entry" directo) para registrar, además de la app, lo que
// tiene que existir aunque la app no esté abierta: los botones de las push de consumos con sus
// handlers (corren también en background) y la revisión rápida que abre el tap en Android
// (QuickReviewActivity, ver plugins/withQuickReviewActivity.js).
import 'expo-router/entry'
import { AppRegistry } from 'react-native'
import { setupPendingNotificationActions } from '@/features/notifications/pendingActions'
import { QuickReviewApp } from '@/features/pending/quickReview/QuickReviewApp'
import { setQuickReviewOpen } from '@/features/pending/quickReview/quickReviewState'

setupPendingNotificationActions()
// Se marca al arrancar la Activity (antes del primer render), para que la app no reaccione a que
// "volvió a primer plano" por esta Activity; QuickReviewApp lo desmarca al cerrarse.
AppRegistry.registerComponent('quickReview', () => {
  setQuickReviewOpen(true)
  return QuickReviewApp
})
