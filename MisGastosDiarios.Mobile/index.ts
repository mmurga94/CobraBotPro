// Entry propio (en vez de "expo-router/entry" directo) para registrar, además de la app, lo que tiene
// que existir aunque la app no esté abierta: los botones de las notificaciones de consumos y la tarea
// que las arma y resuelve en background (ver features/notifications/pendingActions.ts).
import 'expo-router/entry'
import { setupPendingNotificationActions } from '@/features/notifications/pendingActions'

setupPendingNotificationActions()
