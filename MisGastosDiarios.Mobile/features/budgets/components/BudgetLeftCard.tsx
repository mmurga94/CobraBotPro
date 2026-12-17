import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { GradientIcon } from '@/components/GradientIcon'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { formatMoney as fmt } from '@/features/goals/utils'
import { BudgetStatus, BudgetStatusItem } from '../api/budgetsApi'
import { ProgressBar, statusColor } from './BudgetCards'

const MAX_ROWS = 3

/** Cuánto va gastado del período que manda (la semana si tiene tope semanal y es lo que menos le queda). */
function usage(b: BudgetStatusItem): { spent: number; total: number } {
  if (b.availablePeriod === 'Week' && b.weeklyAmount != null && b.weekSpent != null)
    return { spent: b.weekSpent, total: b.weeklyAmount }
  return { spent: b.monthSpent, total: b.monthAmount }
}

function ratio(b: BudgetStatusItem): number {
  const { spent, total } = usage(b)
  return total > 0 ? spent / total : spent > 0 ? 1 : 0
}

/**
 * "Te queda": lo que le queda hoy en sus presupuestos variables, esta semana o este mes, y cuánto es por día.
 * Primero los que están más cerca del límite. Los fijos (alquiler, cuotas) no van: se pagan sí o sí.
 */
export function BudgetLeftCard({ status, symbol, onPress }: {
  status: BudgetStatus | null
  symbol: string
  onPress: () => void
}) {
  const variables = (status?.budgets ?? []).filter(b => b.kind === 'Variable')
  if (variables.length === 0) return null

  const rows = [...variables].sort((a, b) => ratio(b) - ratio(a)).slice(0, MAX_ROWS)
  const more = variables.length - rows.length

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.header}>
        <GradientIcon name="wallet-outline" size={16} />
        <Text style={styles.title}>Te queda</Text>
        <Text style={styles.seeAll}>{more > 0 ? `Ver ${more} más` : 'Ver presupuestos'}</Text>
        <Ionicons name="chevron-forward" size={14} color="#a78bfa" />
      </View>

      {rows.map(b => {
        const { spent, total } = usage(b)
        const pct = total > 0 ? (spent / total) * 100 : 0
        const color = statusColor(pct)
        const isWeek = b.availablePeriod === 'Week'
        const period = isWeek ? 'esta semana' : 'este mes'
        const approx = b.hasUnknown ? '~' : ''
        return (
          <View key={b.id} style={styles.row}>
            <View style={styles.rowTop}>
              <CategoryIcon icon={b.icon} color={b.color} size={30} />
              <View style={styles.rowText}>
                <Text style={styles.name} numberOfLines={1}>{b.name}</Text>
                <Text style={styles.detail} numberOfLines={1}>
                  {b.available > 0
                    ? `${symbol}${fmt(b.perDay)} por día ${isWeek ? 'hasta el domingo' : 'hasta fin de mes'}`
                    : b.available < 0
                      ? `Te pasaste por ${symbol}${fmt(-b.available)} ${period}`
                      : `Llegaste al límite ${period}`}
                </Text>
              </View>
              <View style={styles.amountCol}>
                <Text style={[styles.amount, b.available <= 0 && { color: '#ef4444' }]}>
                  {approx}{symbol}{fmt(Math.max(b.available, 0))}
                </Text>
                <Text style={styles.period}>{period}</Text>
              </View>
            </View>
            <ProgressBar pct={pct} color={color} />
          </View>
        )
      })}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.06)',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  title: { flex: 1, color: '#e5e7eb', fontSize: 13, fontWeight: '600' },
  seeAll: { color: '#a78bfa', fontSize: 12, fontWeight: '600' },
  row: { paddingTop: 4 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  rowText: { flex: 1, minWidth: 0 },
  name: { color: '#e5e7eb', fontSize: 13, fontWeight: '500' },
  detail: { color: '#9ca3af', fontSize: 11, marginTop: 1 },
  amountCol: { alignItems: 'flex-end', flexShrink: 0 },
  amount: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  period: { color: '#9ca3af', fontSize: 10 },
})
