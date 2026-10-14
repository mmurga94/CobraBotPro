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
 * el correo): el usuario reenvía los correos del banco a su dirección de Cerdito. Acá solo se ve cómo va; el
 * botón lleva a /email-forwarding.
 */
export function ForwardingCard({ data, error, onOpen }: Props) {
  // Gmail pidió confirmar y el usuario todavía no abrió el enlace: es lo que falta, aunque ya haya llegado algún
  // correo (uno reenviado a mano, o el de otra cuenta).
  const awaitingConfirmation = !!data?.pendingConfirmation && !data.pendingConfirmation.openedAt
  const working = !!data?.lastEmailReceivedAt && !awaitingConfirmation
  const status = data ? statusOf(data, awaitingConfirmation) : null

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <MaterialCommunityIcons name="gmail" size={22} color="#f87171" />
        <Text style={styles.title}>Gmail</Text>
      </View>

      {status && (
        <View style={styles.status}>
          <View style={[styles.statusDot, { backgroundColor: status.color }]} />
          <Text style={[styles.statusText, { color: status.color }]} numberOfLines={1}>{status.text}</Text>
        </View>
      )}

      {error && !data && <Text style={styles.error}>{error}</Text>}

      {working ? (
        <TouchableOpacity onPress={onOpen} style={styles.openBtn} activeOpacity={0.8}>
          <Text style={styles.openText}>Ver configuración</Text>
          <Ionicons name="chevron-forward" size={16} color="#c4b5fd" />
        </TouchableOpacity>
      ) : (
        <TouchableOpacity onPress={onOpen} style={styles.connectBtn} activeOpacity={0.8}>
          {/* Ya empezó: sigue donde quedó, en la pantalla con «Confirmar el reenvío». No dice lo mismo que ese
              botón, para que no parezca que hay que confirmar dos veces (la guía web nombra este botón). */}
          <Text style={styles.connectText}>{data?.pendingConfirmation ? 'Continuar vinculando' : 'Conectar con Gmail'}</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

/** Sin configurar no lleva estado: el botón "Conectar con Gmail" ya lo dice. */
function statusOf(data: EmailForwarding, awaitingConfirmation: boolean): { color: string; text: string } | null {
  if (awaitingConfirmation) return { color: '#fbbf24', text: 'Gmail pidió confirmar el reenvío' }

  if (data.lastEmailReceivedAt)
    return { color: '#4ade80', text: `Conectado · último correo ${formatWhen(data.lastEmailReceivedAt)}` }

  // Abrió el enlace de confirmación: falta que llegue el primer correo.
  if (data.pendingConfirmation) return { color: '#9ca3af', text: 'Todavía no llega ningún correo' }

  return null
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
  connectBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0A84FF',
  },
  connectText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
})
