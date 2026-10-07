import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import { useGmailConnection } from '../hooks/useGmailConnection'

/**
 * La conexión directa con Gmail (OAuth), de antes del reenvío. Google solo la permite a cuentas de prueba
 * mientras la app no pase su verificación, así que ya no se ofrece: solo aparece si el usuario la tiene,
 * para que pueda quitarla.
 */
export function ConnectGmailRow() {
  const { status, isConnecting, error, disconnect } = useGmailConnection()

  if (!status?.connected) return null

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <FontAwesome
          name="envelope"
          size={18}
          color={status.needsReconnect ? '#f87171' : '#16a34a'}
          style={styles.icon}
        />
        <View style={styles.textWrap}>
          <Text style={styles.label}>Gmail conectado</Text>
          <Text style={[styles.sub, status.needsReconnect && styles.subDanger]} numberOfLines={1}>
            {error ?? (status.needsReconnect ? 'Perdimos el acceso a tu correo' : status.emailAddress)}
          </Text>
        </View>

        {isConnecting ? (
          <ActivityIndicator color="#9ca3af" />
        ) : (
          <TouchableOpacity onPress={disconnect} style={styles.actionBtn} activeOpacity={0.7}>
            <Text style={styles.actionText}>Quitar</Text>
          </TouchableOpacity>
        )}
      </View>
      <Text style={styles.note}>
        Con el reenvío ya no hace falta. Si usas los dos, cada consumo te llega dos veces.
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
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
  actionText: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  note: { color: '#6b7280', fontSize: 12, lineHeight: 17, marginTop: 8 },
})
