import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import { useGmailConnection } from '../hooks/useGmailConnection'

/**
 * Fila del drawer para conectar la cuenta de Gmail donde llegan las notificaciones del banco.
 * Una vez conectada, los consumos entran solos a la cola de revisión.
 */
export function ConnectGmailRow() {
  const { status, isLoading, isConnecting, error, connect, disconnect } = useGmailConnection()

  const connected = status?.connected ?? false
  const needsReconnect = status?.needsReconnect ?? false

  const subtitle = isLoading
    ? 'Cargando…'
    : needsReconnect
      ? 'Perdimos el acceso. Toca para reconectar.'
      : connected
        ? status?.emailAddress
        : 'Registra tus consumos automáticamente'

  return (
    <View style={styles.row}>
      <FontAwesome
        name="envelope"
        size={18}
        color={needsReconnect ? '#f87171' : connected ? '#16a34a' : '#9ca3af'}
        style={styles.icon}
      />
      <View style={styles.textWrap}>
        <Text style={styles.label}>Gmail del banco</Text>
        <Text
          style={[styles.sub, needsReconnect && styles.subDanger]}
          numberOfLines={1}
        >
          {error ?? subtitle}
        </Text>
      </View>

      {isConnecting ? (
        <ActivityIndicator color="#9ca3af" />
      ) : connected && !needsReconnect ? (
        <TouchableOpacity onPress={disconnect} style={styles.actionBtn} activeOpacity={0.7}>
          <Text style={styles.actionGhostText}>Quitar</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          onPress={connect}
          style={[styles.actionBtn, needsReconnect ? styles.actionDanger : styles.actionPrimary]}
          activeOpacity={0.7}
        >
          <Text style={needsReconnect ? styles.actionDangerText : styles.actionPrimaryText}>
            {needsReconnect ? 'Reconectar' : 'Conectar'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  icon: { width: 24, textAlign: 'center' },
  textWrap: { flex: 1, marginLeft: 8, marginRight: 8 },
  label: { color: '#e5e7eb', fontSize: 15 },
  sub: { color: '#6b7280', fontSize: 12, marginTop: 2 },
  subDanger: { color: '#f87171' },
  actionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
  },
  actionPrimary: { backgroundColor: '#16a34a22', borderColor: '#16a34a' },
  actionPrimaryText: { color: '#4ade80', fontSize: 13, fontWeight: '600' },
  actionDanger: { backgroundColor: '#ef444422', borderColor: '#ef4444' },
  actionDangerText: { color: '#fca5a5', fontSize: 13, fontWeight: '600' },
  actionGhostText: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
})
