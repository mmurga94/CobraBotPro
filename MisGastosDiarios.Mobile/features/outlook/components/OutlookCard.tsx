import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { OutlookConnectionStatus } from '../api/outlookApi'

type Props = {
  status: OutlookConnectionStatus | null
  isBusy: boolean
  error: string | null
  onConnect: () => void
  onDisconnect: () => void
}

/**
 * Outlook en "Sincronizar correo". Se conecta con un toque: Microsoft no pide la auditoría que Google exige para
 * leer Gmail, así que no hace falta el reenvío. Graph avisa al backend de cada correo nuevo y el consumo llega
 * al instante.
 */
export function OutlookCard({ status, isBusy, error, onConnect, onDisconnect }: Props) {
  // Mientras carga no se muestra nada: decir "Conectar" a quien ya conectó confunde.
  if (!status && !error) return null

  function confirmDisconnect() {
    Alert.alert(
      'Quitar Outlook',
      'Los consumos de esta cuenta dejarán de registrarse solos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Quitar', style: 'destructive', onPress: onDisconnect },
      ],
    )
  }

  const connected = status?.connected ?? false
  const needsReconnect = connected && status!.needsReconnect

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <MaterialCommunityIcons name="microsoft-outlook" size={22} color="#60a5fa" />
        <Text style={styles.title}>Outlook o Hotmail</Text>
      </View>

      {connected ? (
        <>
          <View style={styles.status}>
            <View style={[styles.statusDot, { backgroundColor: needsReconnect ? '#f87171' : '#4ade80' }]} />
            <Text style={[styles.statusText, { color: needsReconnect ? '#f87171' : '#4ade80' }]} numberOfLines={1}>
              {needsReconnect ? 'Perdimos el acceso a tu correo' : `Conectado · ${status!.emailAddress ?? ''}`}
            </Text>
          </View>
          <Text style={styles.text}>
            {needsReconnect
              ? 'Vuelve a conectarlo para seguir registrando tus consumos.'
              : 'Tus consumos llegan solos, al instante. Si tenías una regla de Outlook que reenvía a Cerdito, bórrala: si no, te llegan dos veces.'}
          </Text>
          <View style={styles.actions}>
            {needsReconnect && <ConnectButton label="Volver a conectar" isBusy={isBusy} onPress={onConnect} />}
            <TouchableOpacity onPress={confirmDisconnect} disabled={isBusy} style={styles.removeBtn} activeOpacity={0.7}>
              {isBusy && !needsReconnect ? (
                <ActivityIndicator color="#9ca3af" size="small" />
              ) : (
                <Text style={styles.removeText}>Quitar</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.text}>
            Conéctalo y tus consumos llegan al instante, sin reenvíos. Solo abrimos los correos de tu banco.
          </Text>
          <View style={styles.actions}>
            <ConnectButton label="Conectar Outlook" isBusy={isBusy} onPress={onConnect} />
          </View>
        </>
      )}

      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  )
}

function ConnectButton({ label, isBusy, onPress }: { label: string; isBusy: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} disabled={isBusy} style={styles.connectBtn} activeOpacity={0.8}>
      {isBusy ? <ActivityIndicator color="#ffffff" size="small" /> : <Text style={styles.connectText}>{label}</Text>}
    </TouchableOpacity>
  )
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
  text: { color: '#9ca3af', fontSize: 13, lineHeight: 19, marginTop: 8 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { flex: 1, fontSize: 12, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  connectBtn: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0A84FF',
  },
  connectText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  removeBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
  },
  removeText: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  error: { color: '#f87171', fontSize: 13, lineHeight: 18, marginTop: 10 },
})
