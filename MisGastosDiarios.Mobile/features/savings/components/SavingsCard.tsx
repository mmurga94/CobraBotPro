import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GradientIcon } from '@/components/GradientIcon'
import { currencySymbol, formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { formatMoney } from '@/features/goals/utils'
import { Savings } from '../types'

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
// Meses anteriores que se muestran debajo del mes en curso.
const PREVIOUS_MONTHS = 3

function monthLabel(month: string): string {
  const [year, m] = month.split('-').map(Number)
  return `${MONTHS[m - 1]} ${year}`
}

interface Props {
  savings: Savings | null
  localCurrency: string
  /** Lo ahorrado en las metas, para mostrarlo junto al total. */
  goalsSaved: number
  onEdit: () => void
}

/** Ahorro total: ahorro inicial + ingresos − gastos, con el neto del mes. Sin configurar, invita a ponerlo. */
export function SavingsCard({ savings, localCurrency, goalsSaved, onEdit }: Props) {
  const symbol = currencySymbol(localCurrency)

  if (!savings?.isConfigured) {
    return (
      <TouchableOpacity style={styles.setupCard} onPress={onEdit} activeOpacity={0.8}>
        <View style={styles.iconCircle}>
          <GradientIcon name="wallet-outline" size={26} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.setupTitle}>¿Cuánto tienes ahorrado?</Text>
          <Text style={styles.setupText}>
            Ponlo una vez y se irá actualizando solo con tus ingresos y gastos de cada mes.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#a78bfa" />
      </TouchableOpacity>
    )
  }

  const [current, ...previous] = savings.months
  const signed = (amount: number) => `${amount < 0 ? '-' : '+'}${symbol}${formatMoney(Math.abs(amount))}`

  return (
    <LinearGradient
      colors={['#20458a', 'rgba(16,25,64,0.5)', 'rgba(13,20,44,0)', 'rgba(13,20,44,0)', 'rgba(41,24,67,0.5)', '#3a184c']}
      locations={[0, 0.15, 0.30, 0.70, 0.95, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.headerRow}>
        <View style={styles.flex}>
          <Text style={styles.label}>Ahorro total</Text>
          <Text style={[styles.total, savings.total < 0 && styles.negative]}>
            {savings.total < 0 ? '-' : ''}{symbol}{formatMoney(Math.abs(savings.total))}
          </Text>
        </View>
        <TouchableOpacity onPress={onEdit} style={styles.editBtn} activeOpacity={0.7}>
          <Ionicons name="pencil" size={13} color="#a78bfa" />
          <Text style={styles.editText}>Ajustar</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.separator} />

      <View style={styles.row}>
        <Text style={styles.rowLabel}>
          Ahorro inicial ({formatLongDate(savings.startDate!.slice(0, 10))})
        </Text>
        <Text style={styles.rowValue}>{symbol}{formatMoney(savings.initialAmount ?? 0)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Ingresos desde entonces</Text>
        <Text style={[styles.rowValue, styles.positive]}>+{symbol}{formatMoney(savings.incomes)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Gastos desde entonces</Text>
        <Text style={[styles.rowValue, styles.negative]}>-{symbol}{formatMoney(savings.expenses)}</Text>
      </View>
      {goalsSaved > 0 && (
        <View style={styles.row}>
          <Text style={styles.rowLabel}>De eso, en tus metas</Text>
          <Text style={styles.rowValue}>{symbol}{formatMoney(goalsSaved)}</Text>
        </View>
      )}

      {current && (
        <>
          <View style={styles.separator} />
          <View style={styles.row}>
            <Text style={styles.monthCurrent}>Este mes va</Text>
            <Text style={[styles.monthCurrentValue, current.net < 0 ? styles.negative : styles.positive]}>
              {signed(current.net)}
            </Text>
          </View>
          {previous.slice(0, PREVIOUS_MONTHS).map(m => (
            <View key={m.month} style={styles.row}>
              <Text style={styles.rowLabel}>{monthLabel(m.month)}</Text>
              <Text style={[styles.rowValue, m.net < 0 ? styles.negative : styles.positive]}>{signed(m.net)}</Text>
            </View>
          ))}
        </>
      )}

      {savings.excludedExpenses > 0 && (
        <Text style={styles.note}>
          {savings.excludedExpenses} gasto(s) en otra moneda sin tipo de cambio no se restaron.
        </Text>
      )}
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  setupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  setupTitle: { color: '#e5e7eb', fontSize: 15, fontWeight: '700' },
  setupText: { color: '#c4b5fd', fontSize: 12, lineHeight: 17, marginTop: 2 },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#3730a366',
    overflow: 'hidden',
  },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  label: { color: '#9ca3af', fontSize: 12, marginBottom: 4 },
  total: { color: '#4ade80', fontSize: 30, fontWeight: '700' },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  editText: { color: '#a78bfa', fontSize: 12, fontWeight: '600' },
  separator: { height: 1, width: '50%', backgroundColor: '#3730a366', marginTop: 12, marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2, gap: 8 },
  rowLabel: { color: '#9ca3af', fontSize: 13, flexShrink: 1 },
  rowValue: { color: '#e5e7eb', fontSize: 13 },
  monthCurrent: { color: '#e5e7eb', fontSize: 14, fontWeight: '600' },
  monthCurrentValue: { fontSize: 14, fontWeight: '700' },
  positive: { color: '#4ade80' },
  negative: { color: '#f87171' },
  note: { color: '#6b7280', fontSize: 11, marginTop: 8 },
})
