import { useMemo, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { GradientIcon } from '@/components/GradientIcon'
import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { PeriodNavigator } from '@/features/expenses/components/PeriodNavigator'
import { useExpenses } from '@/features/expenses/hooks/useExpenses'
import { getDateRange } from '@/features/expenses/utils/periodRange'
import { IncomeCard } from '@/features/incomes/components/IncomeCard'
import { IncomeFormModal } from '@/features/incomes/components/IncomeFormModal'
import { useIncomes } from '@/features/incomes/hooks/useIncomes'
import { Income } from '@/features/incomes/types'
import { buildIncomeSuggestions } from '@/features/incomes/utils/incomeSuggestions'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

// Las sugerencias miran un año: alcanza para el sueldo y los ingresos que se repiten cada tanto.
const SUGGESTION_MONTHS = 12

function money(amount: number): string {
  return amount.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Ingresos del mes, con cuánto queda después de los gastos. */
export default function IncomesScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { localCurrency } = useUserSettings()
  const [periodOffset, setPeriodOffset] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Income | undefined>(undefined)

  const [startDate, endDate] = getDateRange('month', periodOffset)
  const { data: incomes, isLoading, error } = useIncomes(startDate, endDate)
  const { data: expenses } = useExpenses(startDate, endDate)

  const [suggestionsStart] = getDateRange('month', -(SUGGESTION_MONTHS - 1))
  const [, suggestionsEnd] = getDateRange('month', 0)
  const { data: history } = useIncomes(suggestionsStart, suggestionsEnd)
  const suggestions = useMemo(() => buildIncomeSuggestions(history), [history])

  const incomeTotal = incomes.reduce((sum, i) => sum + i.amount, 0)
  const expenseTotal = expenses.reduce(
    (sum, e) => sum + (e.currency === localCurrency ? e.amount : e.localCurrencyAmount ?? 0), 0)
  const balance = incomeTotal - expenseTotal
  const symbol = currencySymbol(localCurrency)

  function openCreate() {
    setEditing(undefined)
    setFormOpen(true)
  }

  function openEdit(income: Income) {
    setEditing(income)
    setFormOpen(true)
  }

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <FontAwesome name="arrow-left" size={18} color="#9ca3af" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ingresos</Text>
        <TouchableOpacity onPress={openCreate} style={styles.addBtn} activeOpacity={0.8}>
          <Ionicons name="add" size={16} color="#ffffff" />
          <Text style={styles.addBtnText}>Agregar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}>
        <PeriodNavigator period="month" offset={periodOffset} onChange={setPeriodOffset} />

        <LinearGradient
          colors={['#20458a', 'rgba(16,25,64,0.5)', 'rgba(13,20,44,0)', 'rgba(13,20,44,0)', 'rgba(41,24,67,0.5)', '#3a184c']}
          locations={[0, 0.15, 0.30, 0.70, 0.95, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.summaryCard}
        >
          <View style={styles.summaryHeader}>
            <View style={styles.flex}>
              <Text style={styles.summaryLabel}>Ingresos del mes</Text>
              <Text style={styles.summaryAmount}>{symbol}{money(incomeTotal)}</Text>
            </View>
            <View style={styles.summaryIconCircle}>
              <GradientIcon name="trending-up-outline" size={30} />
            </View>
          </View>
          <View style={styles.summarySeparator} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryRowLabel}>Gastos del mes</Text>
            <Text style={styles.summaryRowValue}>{symbol}{money(expenseTotal)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryRowLabel}>Te queda</Text>
            <Text style={[styles.summaryRowValue, styles.balance, balance < 0 && styles.balanceNegative]}>
              {balance < 0 ? '-' : ''}{symbol}{money(Math.abs(balance))}
            </Text>
          </View>
        </LinearGradient>

        {isLoading && incomes.length === 0 ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#4ade80" />
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : incomes.length === 0 ? (
          <View style={styles.centered}>
            <Text style={styles.emptyText}>Sin ingresos este mes</Text>
            <Text style={styles.emptyHint}>
              Registra tu sueldo y otros ingresos para saber cuánto te queda y ahorrar para tus metas.
            </Text>
          </View>
        ) : (
          <View>
            {incomes.map((income, index) => (
              <IncomeCard
                key={income.id}
                item={income}
                localCurrency={localCurrency}
                position={
                  incomes.length === 1 ? 'only'
                    : index === 0 ? 'first'
                    : index === incomes.length - 1 ? 'last'
                    : 'middle'
                }
                onPress={() => openEdit(income)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <IncomeFormModal
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        localCurrency={localCurrency}
        suggestions={suggestions}
        income={editing}
      />
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.10)',
  },
  backBtn: { padding: 4, marginRight: 12 },
  headerTitle: { flex: 1, color: '#ffffff', fontSize: 18, fontWeight: '700' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0A84FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  addBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  scrollContent: { padding: 12 },
  summaryCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#3730a366',
    overflow: 'hidden',
  },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryLabel: { color: '#9ca3af', fontSize: 12, marginBottom: 4 },
  summaryAmount: { color: '#4ade80', fontSize: 30, fontWeight: '700' },
  summaryIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summarySeparator: {
    height: 1,
    width: '50%',
    backgroundColor: '#3730a366',
    marginTop: 12,
    marginBottom: 8,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  summaryRowLabel: { color: '#9ca3af', fontSize: 13 },
  summaryRowValue: { color: '#e5e7eb', fontSize: 13 },
  balance: { color: '#4ade80', fontWeight: '700' },
  balanceNegative: { color: '#f87171' },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 8 },
  errorText: { color: '#f87171', fontSize: 14, textAlign: 'center' },
  emptyText: { color: '#e5e7eb', fontSize: 15, fontWeight: '600' },
  emptyHint: { color: '#6b7280', fontSize: 13, textAlign: 'center', lineHeight: 19 },
})
