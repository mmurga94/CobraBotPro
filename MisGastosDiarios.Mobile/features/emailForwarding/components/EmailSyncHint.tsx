import { StyleSheet, Text, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

// En "Agregar gasto" (el "+"), debajo de "Agregar manualmente" y "Desde una foto": el acceso a "Sincronizar
// correo", para que los consumos de la tarjeta se anoten solos. Siempre está, también con el correo ya
// conectado (ahí se ve cómo va); chico para no competir con los dos botones.

export function EmailSyncHint({ onOpen }: { onOpen: () => void }) {
  return (
    <TouchableOpacity style={styles.hint} onPress={onOpen} activeOpacity={0.7}>
      <Ionicons name="mail-outline" size={18} color="#4ade80" />
      <Text style={styles.text}>
        ¿Pagas con tarjeta? <Text style={styles.link}>Sincroniza tu correo</Text> y tus consumos se anotan solos.
      </Text>
      <Ionicons name="chevron-forward" size={16} color="#4ade80" />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#16a34a55',
    backgroundColor: '#16a34a14',
  },
  text: { flex: 1, color: '#d1d5db', fontSize: 13, lineHeight: 18 },
  link: { color: '#4ade80', fontWeight: '700' },
})
