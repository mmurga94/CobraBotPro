import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { DEMO_PHOTO_ITEMS } from './demoData'

// "Captura" de movimientos dibujada con Views (sin imágenes). Imita el screenshot de una app
// bancaria para que la demo de la foto se sienta como subir una foto real.
export function MockStatement() {
  return (
    <View style={styles.frame}>
      <View style={styles.header}>
        <View style={styles.dot} />
        <Text style={styles.headerText}>Movimientos</Text>
      </View>
      {DEMO_PHOTO_ITEMS.map((item, i) => (
        <View key={i} style={[styles.row, i < DEMO_PHOTO_ITEMS.length - 1 && styles.rowBorder]}>
          <View style={styles.rowIcon}>
            <Ionicons name="card-outline" size={16} color="#6b7280" />
          </View>
          <Text style={styles.rowDesc}>{item.description}</Text>
          <Text style={styles.rowAmount}>-{item.amount.toFixed(2)}</Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    width: '82%',
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    transform: [{ rotate: '-2deg' }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#16a34a' },
  headerText: { color: '#111827', fontSize: 15, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11 },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#d1d5db' },
  rowIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowDesc: { flex: 1, color: '#1f2937', fontSize: 14, fontWeight: '600' },
  rowAmount: { color: '#374151', fontSize: 14, fontWeight: '700' },
})
