import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GradientIcon } from '@/components/GradientIcon'
import { currencySymbol, formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { SavingsGoal } from '../types'
import { formatMoney, monthlyNeeded } from '../utils'

interface Props {
  goal: SavingsGoal
  localCurrency: string
  onPress: () => void
}

/** Meta con su barra de progreso: lo ahorrado, lo que falta y cuánto ahorrar por mes si tiene fecha. */
export function GoalCard({ goal, localCurrency, onPress }: Props) {
  const symbol = currencySymbol(localCurrency)
  const progress = goal.targetAmount > 0 ? Math.min(goal.savedAmount / goal.targetAmount, 1) : 1
  const remaining = goal.targetAmount - goal.savedAmount
  const perMonth = monthlyNeeded(goal)
  const reached = remaining <= 0

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.header}>
        <View style={styles.icon}>
          <Ionicons name={reached ? 'trophy-outline' : 'flag-outline'} size={18} color="#a78bfa" />
        </View>
        <Text style={styles.name} numberOfLines={1}>{goal.name}</Text>
        <Text style={styles.percent}>{Math.floor(progress * 100)}%</Text>
        <GradientIcon name="chevron-forward" size={14} />
      </View>

      <View style={styles.track}>
        <LinearGradient
          colors={reached ? ['#22c55e', '#4ade80'] : ['#60a5fa', '#a78bfa']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${progress * 100}%` }]}
        />
      </View>

      <View style={styles.row}>
        <Text style={styles.saved}>{symbol}{formatMoney(goal.savedAmount)}</Text>
        <Text style={styles.target}>de {symbol}{formatMoney(goal.targetAmount)}</Text>
      </View>

      <Text style={styles.detail}>
        {reached
          ? '¡Meta cumplida!'
          : perMonth !== null && goal.targetDate
            ? `Faltan ${symbol}${formatMoney(remaining)} · ${symbol}${formatMoney(perMonth)} al mes hasta el ${formatLongDate(goal.targetDate.slice(0, 10))}`
            : `Faltan ${symbol}${formatMoney(remaining)}`}
      </Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.05)',
    padding: 14,
    marginBottom: 10,
    gap: 8,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#a78bfa22',
  },
  name: { flex: 1, color: '#f9fafb', fontSize: 15, fontWeight: '600' },
  percent: { color: '#c4b5fd', fontSize: 13, fontWeight: '700' },
  track: { height: 8, borderRadius: 4, backgroundColor: '#161D29', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  saved: { color: '#e5e7eb', fontSize: 16, fontWeight: '700' },
  target: { color: '#9ca3af', fontSize: 13 },
  detail: { color: '#6b7280', fontSize: 12 },
})
