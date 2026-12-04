import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { money } from '@/features/analysis/utils/format'
import { formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { Payment } from '../types'
import { localDateOf } from '../utils'

interface Props {
  payment: Payment
  localCurrency: string
}

/** Un pago recibido: cuánto, cuándo, la nota y a qué deudas fue. */
export function PaymentCard({ payment, localCurrency }: Props) {
  const split = payment.applications.length > 1

  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <Ionicons name="cash-outline" size={18} color="#4ade80" />
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.amount} numberOfLines={1}>+{money(payment.amount, localCurrency)}</Text>
          <Text style={styles.date}>{formatLongDate(localDateOf(payment.date))}</Text>
        </View>
        {payment.description ? <Text style={styles.note}>{payment.description}</Text> : null}
        {split && <Text style={styles.splitLabel}>Repartido entre {payment.applications.length} deudas</Text>}
        {payment.applications.map(application => (
          <View key={application.debtId} style={styles.applicationRow}>
            <Ionicons name="return-down-forward-outline" size={12} color="#6b7280" />
            <Text style={styles.applicationText} numberOfLines={1}>{application.debtDescription}</Text>
            {split && <Text style={styles.applicationAmount}>{money(application.amount, localCurrency)}</Text>}
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(74,222,128,0.04)',
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4ade801f',
  },
  body: { flex: 1, gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  amount: { color: '#4ade80', fontSize: 15, fontWeight: '700', flexShrink: 1 },
  date: { color: '#9ca3af', fontSize: 11 },
  note: { color: '#e5e7eb', fontSize: 13 },
  splitLabel: { color: '#9ca3af', fontSize: 11, marginTop: 2 },
  applicationRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  applicationText: { flex: 1, color: '#9ca3af', fontSize: 12 },
  applicationAmount: { color: '#9ca3af', fontSize: 12, fontWeight: '600' },
})
