import { useMemo, useState } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { GradientIcon } from '@/components/GradientIcon'
import { GradientAmount, HighlightCard, Separator } from '@/features/analysis/components/AnalysisCards'
import { money } from '@/features/analysis/utils/format'
import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { formatMoney } from '@/features/goals/utils'
import { DebtorCard } from '@/features/debts/components/DebtorCard'
import { DebtorFormModal } from '@/features/debts/components/DebtorFormModal'
import { useDebtors, useUnpaidDebts } from '@/features/debts/hooks/useDebtsData'
import { Debtor } from '@/features/debts/types'
import { isOverdue, toCents } from '@/features/debts/utils'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

type DebtorRow = { debtor: Debtor; overdue: number; nextDue: string | null }

/**
 * "Me deben": las personas que te deben plata, cuánto te debe cada una y lo vencido. Cada una abre su detalle
 * (`/debtor?id=`), con sus deudas y sus pagos.
 */
export default function DebtorsScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { localCurrency } = useUserSettings()
  const debtors = useDebtors()
  const unpaid = useUnpaidDebts()
  const [formOpen, setFormOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  // Lo vencido y la próxima fecha de pago de cada uno salen de sus deudas sin pagar.
  const rows = useMemo<DebtorRow[]>(() => {
    const today = new Date()
    const byDebtor = new Map<number, { overdueCents: number; nextDue: string | null }>()
    for (const debt of unpaid.data) {
      const entry = byDebtor.get(debt.debtorId) ?? { overdueCents: 0, nextDue: null }
      if (isOverdue(debt, today)) entry.overdueCents += toCents(debt.balance)
      else if (debt.dueDate && (!entry.nextDue || debt.dueDate < entry.nextDue)) entry.nextDue = debt.dueDate
      byDebtor.set(debt.debtorId, entry)
    }
    return debtors.data
      .map(debtor => {
        const entry = byDebtor.get(debtor.id)
        return { debtor, overdue: (entry?.overdueCents ?? 0) / 100, nextDue: entry?.nextDue ?? null }
      })
      // Primero los que tienen algo vencido, después los que más te deben; los que no te deben nada, al final.
      .sort((a, b) =>
        Number(b.overdue > 0) - Number(a.overdue > 0)
        || toCents(b.debtor.totalDebt) - toCents(a.debtor.totalDebt)
        || a.debtor.name.localeCompare(b.debtor.name, 'es'))
  }, [debtors.data, unpaid.data])

  const totalOwed = rows.reduce((sum, row) => sum + toCents(row.debtor.totalDebt), 0) / 100
  const totalOverdue = rows.reduce((sum, row) => sum + toCents(row.overdue), 0) / 100
  const owingCount = rows.filter(row => toCents(row.debtor.totalDebt) > 0).length

  async function onRefresh() {
    setRefreshing(true)
    await Promise.all([debtors.refetch(), unpaid.refetch()])
    setRefreshing(false)
  }

  function openDebtor(debtor: Debtor) {
    router.push({ pathname: '/debtor', params: { id: String(debtor.id) } })
  }

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Volver">
          <FontAwesome name="arrow-left" size={18} color="#9ca3af" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Me deben</Text>
        <TouchableOpacity onPress={() => setFormOpen(true)} style={styles.addBtn} activeOpacity={0.8}>
          <Ionicons name="add" size={16} color="#ffffff" />
          <Text style={styles.addBtnText}>Deudor</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#a78bfa" />}
      >
        {debtors.isLoading && debtors.data.length === 0 ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#a78bfa" />
          </View>
        ) : debtors.error && debtors.data.length === 0 ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>No se pudieron cargar tus deudores.</Text>
            <TouchableOpacity onPress={() => void onRefresh()} style={styles.retryBtn} activeOpacity={0.8}>
              <Text style={styles.retryBtnText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : rows.length === 0 ? (
          <View style={styles.centered}>
            <View style={styles.emptyIcon}>
              <GradientIcon name="people-outline" size={34} />
            </View>
            <Text style={styles.emptyText}>Nadie te debe todavía</Text>
            <Text style={styles.emptyHint}>
              Anota a quién le prestaste o le pagaste algo, cuánto te debe y cuándo te paga. Cuando te pague,
              registras el pago y el saldo se actualiza solo.
            </Text>
            <TouchableOpacity onPress={() => setFormOpen(true)} style={styles.emptyBtn} activeOpacity={0.8}>
              <Text style={styles.emptyBtnText}>Agregar mi primer deudor</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <HighlightCard style={styles.summaryCard}>
              <View style={styles.summaryHeader}>
                <View style={styles.flex}>
                  <Text style={styles.summaryLabel}>Te deben en total</Text>
                  <GradientAmount
                    symbol={currencySymbol(localCurrency)}
                    value={formatMoney(totalOwed)}
                    gradientId="debtors-total"
                  />
                </View>
                <View style={styles.summaryIconCircle}>
                  <GradientIcon name="people-outline" size={28} />
                </View>
              </View>
              <Separator />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryRowLabel}>Vencido</Text>
                <Text style={[styles.summaryRowValue, totalOverdue > 0 && styles.overdue]}>
                  {money(totalOverdue, localCurrency)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryRowLabel}>Personas con deuda</Text>
                <Text style={styles.summaryRowValue}>{owingCount}</Text>
              </View>
            </HighlightCard>

            <Text style={styles.sectionTitle}>Deudores</Text>
            {rows.map(row => (
              <DebtorCard
                key={row.debtor.id}
                debtor={row.debtor}
                overdue={row.overdue}
                nextDue={row.nextDue}
                localCurrency={localCurrency}
                onPress={() => openDebtor(row.debtor)}
              />
            ))}
          </>
        )}
      </ScrollView>

      <DebtorFormModal
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        existingNames={debtors.data.map(debtor => debtor.name)}
        // El detalle se abre cuando el modal ya se cerró: en iOS no conviven las dos animaciones.
        onCreated={debtor => setTimeout(() => openDebtor(debtor), 300)}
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
  summaryCard: { marginBottom: 16 },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryLabel: { color: '#9ca3af', fontSize: 12 },
  summaryIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  summaryRowLabel: { color: '#9ca3af', fontSize: 13 },
  summaryRowValue: { color: '#e5e7eb', fontSize: 13, fontWeight: '600' },
  overdue: { color: '#f87171' },
  sectionTitle: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginBottom: 8, marginLeft: 2 },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 8 },
  errorText: { color: '#f87171', fontSize: 14, textAlign: 'center' },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  retryBtnText: { color: '#c4b5fd', fontSize: 13, fontWeight: '600' },
  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyText: { color: '#e5e7eb', fontSize: 15, fontWeight: '600' },
  emptyHint: { color: '#6b7280', fontSize: 13, textAlign: 'center', lineHeight: 19 },
  emptyBtn: {
    marginTop: 12,
    backgroundColor: '#0A84FF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
  },
  emptyBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
})
