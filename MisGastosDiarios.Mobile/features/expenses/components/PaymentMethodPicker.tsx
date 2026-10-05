import { Ionicons } from '@expo/vector-icons'
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native'
import { PAYMENT_METHOD_ICONS } from '../constants/paymentMethods'
import { PaymentMethod } from '../types'

interface Props {
  paymentMethods: PaymentMethod[]
  /** '' si ninguno. */
  selectedId: string
  onSelect: (id: string) => void
}

/** Fila de chips para elegir con qué se pagó. Tocar el elegido lo quita: es opcional. */
export function PaymentMethodPicker({ paymentMethods, selectedId, onSelect }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      keyboardShouldPersistTaps="handled"
    >
      {paymentMethods.map(m => {
        const active = selectedId === String(m.id)
        return (
          <TouchableOpacity
            key={m.id}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onSelect(active ? '' : String(m.id))}
            activeOpacity={0.7}
          >
            <Ionicons name={PAYMENT_METHOD_ICONS[m.type]} size={13} color={active ? '#a78bfa' : '#6b7280'} />
            <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
              {m.name}
            </Text>
          </TouchableOpacity>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  row: { gap: 6, paddingVertical: 2 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: 180,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
  },
  chipActive: { borderColor: '#a78bfa66', backgroundColor: '#a78bfa1a' },
  chipText: { color: '#9ca3af', fontSize: 12, fontWeight: '600', flexShrink: 1 },
  chipTextActive: { color: '#c4b5fd' },
})
