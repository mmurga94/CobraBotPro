import { useEffect, useState } from 'react'
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { WebView } from 'react-native-webview'
import { pendingExpensesApi } from '../api/pendingExpensesApi'
import { PendingExpenseEmail } from '../types'

type Props = {
  /** El consumo cuyo correo se muestra; null cierra la hoja. */
  pendingExpenseId: number | null
  onClose: () => void
}

// Los correos de los bancos tienen ancho fijo (600-700 px): se ajustan al teléfono. Lo demás queda como vino.
const FIT_TO_SCREEN = `
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { margin: 0; padding: 8px; background: #ffffff; }
  img, table { max-width: 100% !important; height: auto !important; }
</style>`

function formatReceivedAt(iso: string): string {
  const d = new Date(iso)
  const date = d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })
  const time = d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
  return `${date} · ${time}`
}

/**
 * El correo del banco tal cual llegó, para recordar de qué fue un consumo. Sin JavaScript y sin abrir los enlaces:
 * es solo para leerlo.
 */
export function PendingEmailModal({ pendingExpenseId, onClose }: Props) {
  const [email, setEmail] = useState<PendingExpenseEmail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (pendingExpenseId === null) return
    let cancelled = false
    setEmail(null)
    setError(null)
    pendingExpensesApi.getEmail(pendingExpenseId)
      .then(e => { if (!cancelled) setEmail(e) })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'No se pudo cargar el correo.') })
    return () => { cancelled = true }
  }, [pendingExpenseId, attempt])

  return (
    <Modal visible={pendingExpenseId !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.subject} numberOfLines={2}>{email?.subject || 'Correo del banco'}</Text>
              {email && (
                <Text style={styles.meta} numberOfLines={1}>
                  {email.from} · {formatReceivedAt(email.receivedAt)}
                </Text>
              )}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Cerrar">
              <Ionicons name="close" size={22} color="#9ca3af" />
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.centered}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={() => setAttempt(a => a + 1)} style={styles.retryBtn} activeOpacity={0.7}>
                <Text style={styles.retryBtnText}>Reintentar</Text>
              </TouchableOpacity>
            </View>
          ) : !email ? (
            <View style={styles.centered}>
              <ActivityIndicator color="#a78bfa" />
            </View>
          ) : email.html ? (
            <View style={styles.webWrap}>
              <WebView
                source={{ html: FIT_TO_SCREEN + email.html }}
                originWhitelist={['*']}
                javaScriptEnabled={false}
                setSupportMultipleWindows={false}
                // Solo el correo: los enlaces no se abren.
                onShouldStartLoadWithRequest={req => req.url.startsWith('about:') || req.url.startsWith('data:')}
                style={styles.web}
              />
            </View>
          ) : (
            <ScrollView style={styles.textWrap} contentContainerStyle={styles.textContent}>
              <Text style={styles.bodyText} selectable>{email.text}</Text>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    height: '88%',
    backgroundColor: '#0b1220',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 16,
  },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#4b5563', marginTop: 8 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  headerText: { flex: 1, gap: 4 },
  subject: { color: '#e5e7eb', fontSize: 15, fontWeight: '700' },
  meta: { color: '#9ca3af', fontSize: 12 },
  closeBtn: { padding: 4 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  errorText: { color: '#9ca3af', fontSize: 14, textAlign: 'center' },
  retryBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#a78bfa1a',
    borderWidth: 1,
    borderColor: '#a78bfa66',
  },
  retryBtnText: { color: '#c4b5fd', fontSize: 14, fontWeight: '600' },
  webWrap: { flex: 1, marginHorizontal: 12, borderRadius: 12, overflow: 'hidden', backgroundColor: '#ffffff' },
  web: { flex: 1, backgroundColor: '#ffffff' },
  textWrap: { flex: 1, marginHorizontal: 12, borderRadius: 12, backgroundColor: '#161D29' },
  textContent: { padding: 14 },
  bodyText: { color: '#e5e7eb', fontSize: 14, lineHeight: 20 },
})
