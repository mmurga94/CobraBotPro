import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GradientIcon } from '@/components/GradientIcon'
import { money } from '@/features/analysis/utils/format'
import { Debtor } from '../types'
import { countDebts, DueTone, dueStatus, initials, toCents, TONE_COLORS } from '../utils'

interface Props {
  debtor: Debtor
  /** Lo que se muestra a la derecha: lo que te debe, o lo que vence hasta la fecha del filtro. */
  amount?: number
  /** Con el filtro de fecha: cuántas de sus deudas entran (se muestra debajo del monto). */
  debtCount?: number
  /** Lo que ya venció y no pagó. */
  overdue: number
  /** La fecha de pago más próxima de lo que no venció (yyyy-mm-dd). */
  nextDue: string | null
  localCurrency: string
  onPress: () => void
}

/** Fila de "Me deben": quién, cuánto te debe y si tiene algo vencido o cuándo vence lo próximo. */
export function DebtorCard({ debtor, amount = debtor.totalDebt, debtCount, overdue, nextDue, localCurrency, onPress }: Props) {
  const settled = toCents(amount) <= 0
  const status: { text: string; tone: DueTone } = settled
    ? { text: 'No te debe nada', tone: 'paid' }
    : overdue > 0
      ? { text: `Vencido: ${money(overdue, localCurrency)}`, tone: 'overdue' }
      : nextDue
        ? dueStatus({ paid: false, dueDate: nextDue })
        : { text: 'Sin fecha de pago', tone: 'muted' }

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.avatar, settled && styles.avatarSettled]}>
        <Text style={[styles.avatarText, settled && styles.avatarTextSettled]}>{initials(debtor.name)}</Text>
      </View>
      <View style={styles.middle}>
        <Text style={styles.name} numberOfLines={1}>{debtor.name}</Text>
        <Text style={[styles.status, { color: TONE_COLORS[status.tone] }]} numberOfLines={1}>{status.text}</Text>
      </View>
      <View style={styles.right}>
        <View style={styles.amountCol}>
          <Text style={[styles.amount, settled && styles.amountSettled]} numberOfLines={1}>
            {money(amount, localCurrency)}
          </Text>
          {debtCount !== undefined && <Text style={styles.count}>{countDebts(debtCount)}</Text>}
        </View>
        <GradientIcon name="chevron-forward" size={14} />
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.05)',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#a78bfa22',
    borderWidth: 1,
    borderColor: '#a78bfa55',
  },
  avatarSettled: { backgroundColor: '#4ade8014', borderColor: '#4ade8040' },
  avatarText: { color: '#c4b5fd', fontSize: 14, fontWeight: '700' },
  avatarTextSettled: { color: '#86efac' },
  middle: { flex: 1, gap: 3 },
  name: { color: '#f9fafb', fontSize: 15, fontWeight: '600' },
  status: { fontSize: 12 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
  amountCol: { alignItems: 'flex-end', gap: 2 },
  count: { color: '#6b7280', fontSize: 11 },
  amount: { color: '#e5e7eb', fontSize: 15, fontWeight: '700' },
  amountSettled: { color: '#6b7280', fontWeight: '600' },
})
