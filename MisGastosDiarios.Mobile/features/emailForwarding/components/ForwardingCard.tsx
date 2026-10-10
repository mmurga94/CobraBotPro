import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { EmailForwarding } from '../api/emailForwardingApi'
import { formatWhen } from '../utils/formatWhen'

type Props = {
  data: EmailForwarding | null
  error: string | null
  onOpen: () => void
}

/**
 * Gmail en "Sincronizar correo". No se puede conectar como Outlook (Google exige una auditoría paga para leer
 * el correo): el usuario reenvía los correos del banco a su dirección de Cerdito. Acá solo se ve cómo va; los
 * pasos están en la pantalla del reenvío. Sirve igual para cualquier otro correo que sepa reenviar.
 */
export function ForwardingCard({ data, error, onOpen }: Props) {
  const working = !!data?.lastEmailReceivedAt
  const status = data ? statusOf(data) : null

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <MaterialCommunityIcons name="gmail" size={22} color="#f87171" />
        <Text style={styles.title}>Gmail u otro correo</Text>
      </View>

      {status && (
        <View style={styles.status}>
          <View style={[styles.statusDot, { backgroundColor: status.color }]} />
          <Text style={[styles.statusText, { color: status.color }]} numberOfLines={1}>{status.text}</Text>
        </View>
      )}

      <Text style={styles.text}>
        {working
          ? 'Tus consumos llegan solos: el correo reenvía los avisos de tu banco a tu dirección de Cerdito.'
          : 'Se configura una vez: tu correo reenvía los avisos de tu banco a tu dirección de Cerdito.'}
      </Text>

      {error && !data && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity onPress={onOpen} style={styles.openBtn} activeOpacity={0.8}>
        <Text style={styles.openText}>{working ? 'Ver el reenvío' : 'Configurar el reenvío'}</Text>
        <Ionicons name="chevron-forward" size={16} color="#c4b5fd" />
      </TouchableOpacity>
    </View>
  )
}

function statusOf(data: EmailForwarding): { color: string; text: string } {
  if (data.lastEmailReceivedAt)
    return { color: '#4ade80', text: `Funcionando · último correo ${formatWhen(data.lastEmailReceivedAt)}` }

  if (data.pendingConfirmation)
    return data.pendingConfirmation.openedAt
      ? { color: '#9ca3af', text: 'Todavía no llega ningún correo' }
      : { color: '#fbbf24', text: 'Gmail pidió confirmar el reenvío' }

  return { color: '#9ca3af', text: 'Sin configurar' }
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    marginBottom: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.04)',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: '#f9fafb', fontSize: 15, fontWeight: '700' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { flex: 1, fontSize: 12, fontWeight: '600' },
  text: { color: '#9ca3af', fontSize: 13, lineHeight: 19, marginTop: 8 },
  error: { color: '#f87171', fontSize: 13, lineHeight: 18, marginTop: 10 },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  openText: { color: '#c4b5fd', fontSize: 15, fontWeight: '700' },
})
