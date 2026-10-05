import { useEffect, useState } from 'react'
import { BackHandler, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import * as ExpoLinking from 'expo-linking'
import * as Notifications from 'expo-notifications'
import { readPendingPushData } from '@/features/notifications/pendingActions'
import { supabase } from '@/lib/supabase'
import { PendingReview } from '../components/PendingReview'
import { setQuickReviewOpen } from './quickReviewState'

// Con la app cerrada, la respuesta de la push puede llegar un instante después de montar: se espera
// antes de concluir que el tap no era de un consumo.
const RESPONSE_GRACE_MS = 1500

/**
 * Revisión rápida que abre el tap en una push (solo Android). Corre en QuickReviewActivity, una
 * Activity transparente aparte de la app (plugins/withQuickReviewActivity.js): se muestra encima de
 * lo que el usuario estaba usando y, al terminar, se cierra y lo devuelve ahí sin abrir la app.
 *
 * expo-notifications manda a esa Activity TODOS los taps, así que las push que no son de consumos
 * (recordatorio diario, reconectar Gmail) o sin sesión se reenvían a la app.
 */
export function QuickReviewApp() {
  useEffect(() => () => setQuickReviewOpen(false), [])

  return (
    <SafeAreaProvider>
      <QuickReview />
    </SafeAreaProvider>
  )
}

/** Cierra la Activity: Android vuelve a la app que el usuario estaba usando. */
function close() {
  BackHandler.exitApp()
}

function openApp() {
  void Linking.openURL(ExpoLinking.createURL('/'))
  close()
}

function QuickReview() {
  const insets = useSafeAreaInsets()
  const response = Notifications.useLastNotificationResponse()
  const [hasSession, setHasSession] = useState<boolean | null>(null)

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data }) => setHasSession(!!data.session))
      .catch(() => setHasSession(false))
  }, [])

  const data = response ? readPendingPushData(response.notification.request.content) : undefined
  const isPendingPush = data?.action === 'review-pending'

  useEffect(() => {
    if (response === undefined || hasSession === null) return
    if (hasSession && isPendingPush) return
    if (!hasSession || response) {
      openApp()
      return
    }
    const timer = setTimeout(openApp, RESPONSE_GRACE_MS)
    return () => clearTimeout(timer)
  }, [response, hasSession, isPendingPush])

  if (!response || !hasSession || !isPendingPush) return null

  return (
    <View style={styles.backdrop}>
      <LinearGradient
        colors={['#000614', '#071734']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.sheet, { paddingBottom: insets.bottom }]}
      >
        <View style={styles.sheetHandle} />
        <View style={styles.header}>
          <Text style={styles.title}>Consumos por revisar</Text>
          <TouchableOpacity onPress={close} style={styles.iconBtn} hitSlop={8}>
            <Ionicons name="close" size={22} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        {/* key: otra push tocada con la revisión abierta reinicia el mazo en ese consumo. */}
        <PendingReview
          key={response.notification.request.identifier}
          focusId={data?.pendingExpenseId ? String(data.pendingExpenseId) : undefined}
          onFinish={close}
        />
      </LinearGradient>
    </View>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  // Mismo patrón que las hojas de la app (p. ej. filtros de Gastos): manija + radio 20.
  sheet: {
    height: '88%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    overflow: 'hidden',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#4b5563',
    marginTop: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 12,
    paddingTop: 8,
  },
  title: { color: '#f9fafb', fontSize: 17, fontWeight: '700' },
  iconBtn: { padding: 6 },
})
