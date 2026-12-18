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
import { DueDateFilter } from '@/features/debts/components/DueDateFilter'
import { useDebtors, useUnpaidDebts } from '@/features/debts/hooks/useDebtsData'
import { Debtor } from '@/features/debts/types'
import { dueLimitLabel, isDueBy, isOverdue, toCents } from '@/features/debts/utils'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

type DebtorRow = {
  debtor: Debtor
  /** Lo que te debe: todo, o con el filtro lo que vence hasta esa fecha. */
  amount: number
  /** Cuántas deudas pendientes entran en el filtro. */
  debtCount: number
  overdue: number
  nextDue: string | null
}

/**
 * "Me deben": las personas que te deben plata, cuánto te debe cada una y lo vencido. Con "Vence hasta" se ve
 * cuánto te tienen que pagar hasta una fecha (lo vencido incluido) y quiénes. Cada una abre su detalle
 * (`/debtor?id=`, con la misma fecha), con sus deudas y sus pagos.
 */
export default function DebtorsScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { localCurrency } = useUserSettings()
  const debtors = useDebtors()
  const unpaid = useUnpaidDebts()
  const [formOpen, setFormOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  // "Vence hasta" (yyyy-mm-dd); null: todo lo que te deben.
  const [dueLimit, setDueLimit] = useState<string | null>(null)

  // Lo de cada uno (con el filtro), lo vencido y la próxima fecha de pago salen de sus deudas sin pagar.
  const rows = useMemo<DebtorRow[]>(() => {
    const today = new Date()
    const byDebtor = new Map<number, { cents: number; count: number; overdueCents: number; nextDue: string | null }>()
    for (const debt of unpaid.data) {
      if (!isDueBy(debt, dueLimit)) continue
      const entry = byDebtor.get(debt.debtorId) ?? { cents: 0, count: 0, overdueCents: 0, nextDue: null }
      entry.cents += toCents(debt.balance)
      entry.count += 1
      if (isOverdue(debt, today)) entry.overdueCents += toCents(debt.balance)
      else if (debt.dueDate && (!entry.nextDue || debt.dueDate < entry.nextDue)) entry.nextDue = debt.dueDate
      byDebtor.set(debt.debtorId, entry)
    }
    return debtors.data
      .map(debtor => {
        const entry = byDebtor.get(debtor.id)
        return {
          debtor,
          // Sin filtro, el saldo del backend (cuenta aunque la lista de deudas no haya cargado).
          amount: dueLimit ? (entry?.cents ?? 0) / 100 : debtor.totalDebt,
          debtCount: entry?.count ?? 0,
          overdue: (entry?.overdueCents ?? 0) / 100,
          nextDue: entry?.nextDue ?? null,
        }
      })
      // Con el filtro, solo los que tienen algo que vence hasta esa fecha.
      .filter(row => !dueLimit || toCents(row.amount) > 0)
      // Primero los que tienen algo vencido, después los que más te deben; los que no te deben nada, al final.
      .sort((a, b) =>
        Number(b.overdue > 0) - Number(a.overdue > 0)
        || toCents(b.amount) - toCents(a.amount)
        || a.debtor.name.localeCompare(b.debtor.name, 'es'))
  }, [debtors.data, unpaid.data, dueLimit])

  const totalOwed = debtors.data.reduce((sum, debtor) => sum + toCents(debtor.totalDebt), 0) / 100
  const shownTotal = rows.reduce((sum, row) => sum + toCents(row.amount), 0) / 100
  const totalOverdue = rows.reduce((sum, row) => sum + toCents(row.overdue), 0) / 100
  const owingCount = rows.filter(row => toCents(row.amount) > 0).length
  const shownDebtCount = rows.reduce((sum, row) => sum + row.debtCount, 0)
  // Con el filtro no entran: se avisa para que el total no confunda.
  const undatedCount = dueLimit ? unpaid.data.filter(debt => !debt.dueDate).length : 0
  // El filtro sale de las deudas: mientras cargan (o si fallaron) no hay números que mostrar.
  const filterPending = !!dueLimit && unpaid.data.length === 0 && (unpaid.isLoading || !!unpaid.error)

  async function onRefresh() {
    setRefreshing(true)
    await Promise.all([debtors.refetch(), unpaid.refetch()])
    setRefreshing(false)
  }

  function openDebtor(debtor: Debtor) {
    // Con la misma fecha: su detalle filtra sus deudas y el cobro por WhatsApp va con eso.
    const params = dueLimit ? { id: String(debtor.id), dueDate: dueLimit } : { id: String(debtor.id) }
    router.push({ pathname: '/debtor', params })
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
        ) : debtors.data.length === 0 ? (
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
                  <Text style={styles.summaryLabel}>{dueLimit ? dueLimitLabel(dueLimit) : 'Te deben en total'}</Text>
                  {filterPending ? (
                    <ActivityIndicator color="#a78bfa" style={styles.summaryLoading} />
                  ) : (
                    <GradientAmount
                      symbol={currencySymbol(localCurrency)}
                      value={formatMoney(dueLimit ? shownTotal : totalOwed)}
                      gradientId="debtors-total"
                    />
                  )}
                </View>
                <View style={styles.summaryIconCircle}>
                  <GradientIcon name="people-outline" size={28} />
                </View>
              </View>
              <Separator />
              {dueLimit && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryRowLabel}>Te deben en total</Text>
                  <Text style={styles.summaryRowValue}>{money(totalOwed, localCurrency)}</Text>
                </View>
              )}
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
              {dueLimit && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryRowLabel}>Deudas</Text>
                  <Text style={styles.summaryRowValue}>{shownDebtCount}</Text>
                </View>
              )}
            </HighlightCard>

            <View style={styles.filter}>
              <DueDateFilter value={dueLimit} onChange={setDueLimit} />
              {undatedCount > 0 && (
                <Text style={styles.filterNote}>
                  No incluye {undatedCount === 1 ? 'la deuda' : `las ${undatedCount} deudas`} sin fecha de pago.
                </Text>
              )}
            </View>

            <Text style={styles.sectionTitle}>Deudores</Text>
            {filterPending ? (
              unpaid.error ? (
                <View style={styles.centered}>
                  <Text style={styles.errorText}>No se pudieron cargar las deudas.</Text>
                  <TouchableOpacity onPress={() => void onRefresh()} style={styles.retryBtn} activeOpacity={0.8}>
                    <Text style={styles.retryBtnText}>Reintentar</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <ActivityIndicator color="#a78bfa" style={styles.listLoading} />
              )
            ) : rows.length === 0 ? (
              // Sin filtro están todos los deudores: vacía solo puede quedar con una fecha.
              dueLimit && <Text style={styles.filterEmpty}>Nada {dueLimitLabel(dueLimit).toLowerCase()}.</Text>
            ) : (
              rows.map(row => (
                <DebtorCard
                  key={row.debtor.id}
                  debtor={row.debtor}
                  amount={row.amount}
                  debtCount={dueLimit ? row.debtCount : undefined}
                  overdue={row.overdue}
                  nextDue={row.nextDue}
                  localCurrency={localCurrency}
                  onPress={() => openDebtor(row.debtor)}
                />
              ))
            )}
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
  summaryLoading: { alignSelf: 'flex-start', marginVertical: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  summaryRowLabel: { color: '#9ca3af', fontSize: 13 },
  summaryRowValue: { color: '#e5e7eb', fontSize: 13, fontWeight: '600' },
  overdue: { color: '#f87171' },
  filter: { marginBottom: 16 },
  filterNote: { color: '#6b7280', fontSize: 12, marginTop: 6, marginLeft: 2 },
  filterEmpty: { color: '#6b7280', fontSize: 13, textAlign: 'center', marginTop: 16 },
  listLoading: { marginTop: 24 },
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
