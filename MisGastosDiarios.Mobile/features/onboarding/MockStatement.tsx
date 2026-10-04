import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { IoniconName } from '@/features/expenses/constants/categoryIcons'

// Datos predefinidos de la demo guiada. Se mantienen sincronizados:
// - lo que dibuja <MockStatement /> (la "foto" de movimientos),
// - los gastos que la simulación "extrae",
// - la categoría que cada gasto trae ya seleccionada.
export const MOCK_GUIDED_CATEGORIES: { name: string; color: string; icon: IoniconName }[] = [
  { name: 'Transporte', color: '#60a5fa', icon: 'car' },
  { name: 'Restaurantes', color: '#fb923c', icon: 'restaurant' },
  { name: 'Supermercado', color: '#4ade80', icon: 'cart' },
]

// `categoryIndex` referencia la categoría de MOCK_GUIDED_CATEGORIES que queda seleccionada.
export const MOCK_STATEMENT_ITEMS: { description: string; amount: number; categoryIndex: number }[] = [
  { description: 'Uber', amount: 12.9, categoryIndex: 0 },
  { description: 'Starbucks', amount: 18.5, categoryIndex: 1 },
  { description: 'Metro', amount: 64.3, categoryIndex: 2 },
]

// "Captura" de movimientos dibujada con Views (sin imágenes). Imita el screenshot de una app
// bancaria para que la demo guiada se sienta como subir una foto real.
export function MockStatement() {
  return (
    <View style={styles.frame}>
      <View style={styles.header}>
        <View style={styles.dot} />
        <Text style={styles.headerText}>Movimientos</Text>
      </View>
      {MOCK_STATEMENT_ITEMS.map((item, i) => (
        <View key={i} style={[styles.row, i < MOCK_STATEMENT_ITEMS.length - 1 && styles.rowBorder]}>
          <View style={styles.rowIcon}>
            <Ionicons name="card-outline" size={16} color="#9ca3af" />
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
