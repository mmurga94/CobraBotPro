// Entry propio (en vez de "expo-router/entry" directo) para registrar, además de la app, lo que
// tiene que existir aunque la app no esté abierta: los botones de las push de consumos con sus
// handlers (corren también en background) y la revisión rápida que abre el tap en Android
// (QuickReviewActivity, ver plugins/withQuickReviewActivity.js).
import 'expo-router/entry'
import { AppRegistry } from 'react-native'
import { setupPendingNotificationActions } from '@/features/notifications/pendingActions'
import { QuickReviewApp } from '@/features/pending/quickReview/QuickReviewApp'

setupPendingNotificationActions()
AppRegistry.registerComponent('quickReview', () => QuickReviewApp)
