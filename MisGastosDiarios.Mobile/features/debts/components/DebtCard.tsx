import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { money } from '@/features/analysis/utils/format'
import { Debt } from '../types'
import { dueStatus, toCents, TONE_COLORS } from '../utils'

interface Props {
  debt: Debt
  localCurrency: string
  /** Editarla (o verla con sus pagos, si ya tiene). */
  onPress: () => void
  /** "Registrar pago" de esta deuda; no aparece si ya está pagada. */
  onPay: () => void
}

/** Una deuda: lo que falta (o el monto, si ya la pagó), cuándo vence y lo que lleva pagado. */
export function DebtCard({ debt, localCurrency, onPress, onPay }: Props) {
  const status = dueStatus(debt)
  const partial = !debt.paid && toCents(debt.amountPaid) > 0
  const progress = debt.amount > 0 ? Math.min(debt.amountPaid / debt.amount, 1) : 0

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.row}>
        <View style={[styles.icon, debt.paid && styles.iconPaid]}>
          <Ionicons
            name={debt.paid ? 'checkmark-done-outline' : 'receipt-outline'}
            size={17}
            color={debt.paid ? '#4ade80' : '#a78bfa'}
          />
        </View>
        <View style={styles.middle}>
          <Text style={[styles.description, debt.paid && styles.descriptionPaid]} numberOfLines={2}>
            {debt.description}
          </Text>
          <Text style={[styles.status, { color: TONE_COLORS[status.tone] }]} numberOfLines={1}>{status.text}</Text>
        </View>
        <View style={styles.right}>
          <Text style={[styles.amount, debt.paid && styles.amountPaid]} numberOfLines={1}>
            {money(debt.paid ? debt.amount : debt.balance, localCurrency)}
          </Text>
          {partial && <Text style={styles.of} numberOfLines={1}>de {money(debt.amount, localCurrency)}</Text>}
        </View>
      </View>

      {partial && (
        <View style={styles.progressBlock}>
          <View style={styles.track}>
            <LinearGradient
              colors={['#60a5fa', '#a78bfa']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.fill, { width: `${progress * 100}%` }]}
            />
          </View>
          <Text style={styles.progressText}>Te pagó {money(debt.amountPaid, localCurrency)}</Text>
        </View>
      )}

      {!debt.paid && (
        <TouchableOpacity
          style={styles.payBtn}
          onPress={onPay}
          activeOpacity={0.75}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Ionicons name="cash-outline" size={14} color="#86efac" />
          <Text style={styles.payBtnText}>Registrar pago</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card: {
    padding: 12,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.05)',
    gap: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#a78bfa22',
  },
  iconPaid: { backgroundColor: '#4ade801a' },
  middle: { flex: 1, gap: 3 },
  description: { color: '#f9fafb', fontSize: 14, fontWeight: '600' },
  descriptionPaid: { color: '#9ca3af' },
  status: { fontSize: 12 },
  right: { alignItems: 'flex-end', gap: 2, flexShrink: 0, maxWidth: '45%' },
  amount: { color: '#e5e7eb', fontSize: 15, fontWeight: '700' },
  amountPaid: { color: '#6b7280', fontWeight: '600', textDecorationLine: 'line-through' },
  of: { color: '#6b7280', fontSize: 11 },
  progressBlock: { marginLeft: 48, gap: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: '#161D29', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  progressText: { color: '#9ca3af', fontSize: 11 },
  payBtn: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#16a34a66',
    backgroundColor: '#16a34a1f',
  },
  payBtnText: { color: '#86efac', fontSize: 12, fontWeight: '600' },
})
