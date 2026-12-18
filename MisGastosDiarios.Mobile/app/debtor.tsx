import { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { debtsApi } from '@/features/debts/api/debtsApi'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { GradientIcon } from '@/components/GradientIcon'
import { GradientAmount, HighlightCard, Separator } from '@/features/analysis/components/AnalysisCards'
import { ChipGroup, SegmentedControl } from '@/features/analysis/components/Choices'
import { money } from '@/features/analysis/utils/format'
import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { formatMoney } from '@/features/goals/utils'
import { DebtCard } from '@/features/debts/components/DebtCard'
import { DebtFormModal } from '@/features/debts/components/DebtFormModal'
import { DebtorFormModal } from '@/features/debts/components/DebtorFormModal'
import { DueDateFilter } from '@/features/debts/components/DueDateFilter'
import { PaymentCard } from '@/features/debts/components/PaymentCard'
import { PaymentFormModal } from '@/features/debts/components/PaymentFormModal'
import { useDebtorDebts, useDebtorPayments, useDebtors } from '@/features/debts/hooks/useDebtsData'
import { Debt } from '@/features/debts/types'
import {
  countDebts,
  dueLimitLabel,
  errorMessage,
  isDueBy,
  parseDueLimit,
  sortDebts,
  summarizeDebts,
  toCents,
} from '@/features/debts/utils'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

type Tab = 'debts' | 'payments'
type Filter = 'pending' | 'paid' | 'all'

/**
 * Detalle de un deudor (`?id=`): cuánto te debe, sus deudas (agregar, editar, registrar un pago a una) y los
 * pagos que te hizo. Un pago general se reparte solo entre sus deudas, primero lo que vence antes.
 * "Vence hasta" (`?dueDate=`, viene de la lista) filtra sus deudas y decide qué va en el cobro por WhatsApp.
 */
export default function DebtorScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { id, dueDate } = useLocalSearchParams<{ id?: string; dueDate?: string }>()
  const debtorId = Number(id)
  const { localCurrency } = useUserSettings()
  const debtors = useDebtors()
  const debts = useDebtorDebts(debtorId)
  const payments = useDebtorPayments(debtorId)

  const [view, setView] = useState<Tab>('debts')
  const [filter, setFilter] = useState<Filter>('pending')
  const [dueLimit, setDueLimit] = useState<string | null>(() => parseDueLimit(dueDate))
  const [debtorFormOpen, setDebtorFormOpen] = useState(false)
  // Se guarda la deuda aunque se cierre, para que no cambie el contenido mientras baja el modal.
  const [debtForm, setDebtForm] = useState<{ open: boolean; debt?: Debt }>({ open: false })
  const [paymentForm, setPaymentForm] = useState<{ open: boolean; debtId: number | null }>({ open: false, debtId: null })
  const [refreshing, setRefreshing] = useState(false)
  const [whatsAppLoading, setWhatsAppLoading] = useState(false)
  const [whatsAppError, setWhatsAppError] = useState<string | null>(null)

  const debtor = debtors.data.find(d => d.id === debtorId)
  const summary = useMemo(() => summarizeDebts(debts.data), [debts.data])
  const sorted = useMemo(() => sortDebts(debts.data), [debts.data])
  const canPay = debts.data.some(debt => !debt.paid && toCents(debt.balance) > 0)
  // Con "Vence hasta", la lista y los números de abajo son solo de esas deudas.
  const datedDebts = sorted.filter(debt => isDueBy(debt, dueLimit))
  const pendingCount = datedDebts.filter(debt => !debt.paid).length
  const paidCount = datedDebts.length - pendingCount
  const visibleDebts = datedDebts.filter(debt => filter === 'all' || (filter === 'paid') === debt.paid)
  // Lo que se le cobra por WhatsApp: sus pendientes, o los que vencen hasta la fecha elegida.
  const toCollect = datedDebts.filter(debt => !debt.paid && toCents(debt.balance) > 0)
  const toCollectAmount = toCollect.reduce((sum, debt) => sum + toCents(debt.balance), 0) / 100
  const balance = debts.data.length > 0 ? summary.balance : debtor?.totalDebt ?? 0
  const progress = summary.total > 0 ? Math.min(summary.paid / summary.total, 1) : 0

  async function onRefresh() {
    setRefreshing(true)
    await Promise.all([debtors.refetch(), debts.refetch(), payments.refetch()])
    setRefreshing(false)
  }

  function openPayment(debtId: number | null) {
    setPaymentForm({ open: true, debtId })
  }

  // El backend arma el mensaje (sus deudas pendientes y el total, en la moneda del usuario) y el enlace a su número.
  async function remindByWhatsApp() {
    if (whatsAppLoading) return
    setWhatsAppLoading(true)
    setWhatsAppError(null)
    try {
      await Linking.openURL(await debtsApi.getWhatsAppUrl(debtorId, dueLimit))
    } catch (e) {
      setWhatsAppError(errorMessage(e, 'No se pudo abrir WhatsApp. Intenta de nuevo.'))
    } finally {
      setWhatsAppLoading(false)
    }
  }

  function callDebtor() {
    if (!debtor?.phone) return
    Linking.openURL(`tel:${debtor.phone.replace(/[^\d+]/g, '')}`).catch(() => {})
  }

  const header = (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Volver">
        <FontAwesome name="arrow-left" size={18} color="#9ca3af" />
      </TouchableOpacity>
      <Text style={styles.headerTitle} numberOfLines={1}>{debtor?.name ?? ''}</Text>
      {debtor && (
        <TouchableOpacity onPress={() => setDebtorFormOpen(true)} style={styles.editBtn} activeOpacity={0.8}>
          <Ionicons name="pencil-sharp" size={13} color="#c4b5fd" />
          <Text style={styles.editBtnText}>Editar</Text>
        </TouchableOpacity>
      )}
    </View>
  )

  if (!debtor) {
    const failed = !!debtors.error && debtors.data.length === 0
    return (
      <LinearGradient
        colors={['#000614', '#071734']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.container, { paddingTop: insets.top }]}
      >
        {header}
        <View style={styles.centered}>
          {debtors.isLoading ? (
            <ActivityIndicator size="large" color="#a78bfa" />
          ) : failed ? (
            <>
              <Text style={styles.errorText}>No se pudo cargar. Revisa tu conexión.</Text>
              <TouchableOpacity onPress={() => void onRefresh()} style={styles.retryBtn} activeOpacity={0.8}>
                <Text style={styles.retryBtnText}>Reintentar</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.emptyText}>No encontramos a este deudor</Text>
              <TouchableOpacity onPress={() => router.back()} style={styles.retryBtn} activeOpacity={0.8}>
                <Text style={styles.retryBtnText}>Volver</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </LinearGradient>
    )
  }

  const debtsLoaded = !debts.isLoading || debts.data.length > 0
  const paymentsLoaded = !payments.isLoading || payments.data.length > 0

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      {header}

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#a78bfa" />}
      >
        <HighlightCard style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.flex}>
              <Text style={styles.summaryLabel}>Te debe</Text>
              <GradientAmount
                symbol={currencySymbol(localCurrency)}
                value={formatMoney(balance)}
                gradientId={`debtor-${debtorId}-balance`}
              />
            </View>
            {debtor.phone && (
              <TouchableOpacity onPress={callDebtor} style={styles.callBtn} accessibilityLabel={`Llamar a ${debtor.name}`}>
                <GradientIcon name="call-outline" size={22} />
              </TouchableOpacity>
            )}
          </View>
          {debtor.phone && <Text style={styles.phone}>{debtor.phone}</Text>}

          {summary.total > 0 && (
            <View style={styles.track}>
              <LinearGradient
                colors={canPay ? ['#60a5fa', '#a78bfa'] : ['#22c55e', '#4ade80']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.fill, { width: `${progress * 100}%` }]}
              />
            </View>
          )}
          {debts.data.length > 0 && (
            <>
              <Separator />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryRowLabel}>Total de sus deudas</Text>
                <Text style={styles.summaryRowValue}>{money(summary.total, localCurrency)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryRowLabel}>Ya te pagó</Text>
                <Text style={[styles.summaryRowValue, summary.paid > 0 && styles.paid]}>
                  {money(summary.paid, localCurrency)}
                </Text>
              </View>
              {summary.overdue > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryRowLabel}>Vencido</Text>
                  <Text style={[styles.summaryRowValue, styles.overdue]}>{money(summary.overdue, localCurrency)}</Text>
                </View>
              )}
            </>
          )}
        </HighlightCard>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.newDebtBtn]}
            onPress={() => setDebtForm({ open: true })}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={18} color="#c4b5fd" />
            <Text style={styles.newDebtBtnText}>Nueva deuda</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.payBtn, !canPay && styles.payBtnDisabled]}
            onPress={() => openPayment(null)}
            disabled={!canPay}
            activeOpacity={0.85}
          >
            <Ionicons name="cash-outline" size={17} color={canPay ? '#ffffff' : '#9ca3af'} />
            <Text style={[styles.payBtnText, !canPay && styles.payBtnTextDisabled]}>Registrar pago</Text>
          </TouchableOpacity>
        </View>

        {/* "Vence hasta": filtra sus deudas y es lo que se cobra por WhatsApp (el backend arma el mensaje con
            la misma fecha). */}
        {debts.data.length > 0 && (
          <View style={styles.collect}>
            <DueDateFilter value={dueLimit} onChange={setDueLimit} />
            {dueLimit && (
              <View style={styles.collectSummary}>
                <Text style={styles.collectLabel}>{dueLimitLabel(dueLimit)}</Text>
                <Text style={[styles.collectValue, toCollect.length === 0 && styles.collectValueMuted]}>
                  {toCollect.length > 0
                    ? `${money(toCollectAmount, localCurrency)} · ${countDebts(toCollect.length)}`
                    : 'Nada pendiente'}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Cobrar por WhatsApp: con algo pendiente (hasta la fecha elegida); sin teléfono, se ofrece agregarlo. */}
        {canPay && (debtor.phone ? (
          <>
            <TouchableOpacity
              style={[styles.whatsAppBtn, toCollect.length === 0 && styles.whatsAppBtnDisabled]}
              onPress={() => void remindByWhatsApp()}
              disabled={whatsAppLoading || toCollect.length === 0}
              activeOpacity={0.8}
            >
              {whatsAppLoading
                ? <ActivityIndicator color="#4ade80" />
                : <FontAwesome name="whatsapp" size={18} color={toCollect.length > 0 ? '#4ade80' : '#6b7280'} />}
              <Text style={[styles.whatsAppBtnText, toCollect.length === 0 && styles.whatsAppBtnTextDisabled]}>
                {toCollect.length > 0
                  ? `Cobrar ${money(toCollectAmount, localCurrency)} por WhatsApp`
                  : 'Nada que cobrar hasta esa fecha'}
              </Text>
            </TouchableOpacity>
            {whatsAppError && <Text style={styles.whatsAppError}>{whatsAppError}</Text>}
          </>
        ) : (
          <TouchableOpacity onPress={() => setDebtorFormOpen(true)} style={styles.addPhoneHint} activeOpacity={0.7}>
            <FontAwesome name="whatsapp" size={14} color="#6b7280" />
            <Text style={styles.addPhoneHintText}>Agrega su teléfono para cobrarle por WhatsApp</Text>
          </TouchableOpacity>
        ))}

        <SegmentedControl<Tab>
          options={[
            { value: 'debts', label: debtsLoaded ? `Deudas (${debts.data.length})` : 'Deudas' },
            { value: 'payments', label: paymentsLoaded ? `Pagos (${payments.data.length})` : 'Pagos' },
          ]}
          value={view}
          onChange={setView}
        />

        <View style={styles.listArea}>
          {view === 'debts' ? (
            debts.isLoading && debts.data.length === 0 ? (
              <ActivityIndicator color="#a78bfa" style={styles.listLoading} />
            ) : debts.error && debts.data.length === 0 ? (
              <View style={styles.centered}>
                <Text style={styles.errorText}>No se pudieron cargar sus deudas.</Text>
                <TouchableOpacity onPress={() => void debts.refetch()} style={styles.retryBtn} activeOpacity={0.8}>
                  <Text style={styles.retryBtnText}>Reintentar</Text>
                </TouchableOpacity>
              </View>
            ) : debts.data.length === 0 ? (
              <View style={styles.centered}>
                <View style={styles.emptyIcon}>
                  <GradientIcon name="receipt-outline" size={30} />
                </View>
                <Text style={styles.emptyText}>Todavía no le anotaste deudas</Text>
                <Text style={styles.emptyHint}>Agrega por qué te debe, cuánto y, si quieres, cuándo te paga.</Text>
                <TouchableOpacity onPress={() => setDebtForm({ open: true })} style={styles.emptyBtn} activeOpacity={0.8}>
                  <Text style={styles.emptyBtnText}>Agregar deuda</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.filters}>
                  <ChipGroup<Filter>
                    stretch
                    options={[
                      { value: 'pending', label: `Pendientes (${pendingCount})` },
                      { value: 'paid', label: `Pagadas (${paidCount})` },
                      { value: 'all', label: 'Todas' },
                    ]}
                    value={filter}
                    onChange={setFilter}
                  />
                </View>
                {visibleDebts.length === 0 ? (
                  <Text style={styles.filterEmpty}>
                    {dueLimit
                      ? `Ninguna deuda ${filter === 'paid' ? 'pagada ' : filter === 'pending' ? 'pendiente ' : ''}`
                        + `${dueLimitLabel(dueLimit).toLowerCase()}.`
                      : filter === 'pending'
                        ? 'Ya te pagó todas sus deudas.'
                        : 'Todavía no terminó de pagar ninguna deuda.'}
                  </Text>
                ) : (
                  visibleDebts.map(debt => (
                    <DebtCard
                      key={debt.id}
                      debt={debt}
                      localCurrency={localCurrency}
                      onPress={() => setDebtForm({ open: true, debt })}
                      onPay={() => openPayment(debt.id)}
                    />
                  ))
                )}
              </>
            )
          ) : payments.isLoading && payments.data.length === 0 ? (
            <ActivityIndicator color="#a78bfa" style={styles.listLoading} />
          ) : payments.error && payments.data.length === 0 ? (
            <View style={styles.centered}>
              <Text style={styles.errorText}>No se pudieron cargar sus pagos.</Text>
              <TouchableOpacity onPress={() => void payments.refetch()} style={styles.retryBtn} activeOpacity={0.8}>
                <Text style={styles.retryBtnText}>Reintentar</Text>
              </TouchableOpacity>
            </View>
          ) : payments.data.length === 0 ? (
            <View style={styles.centered}>
              <View style={styles.emptyIcon}>
                <GradientIcon name="cash-outline" size={30} />
              </View>
              <Text style={styles.emptyText}>Todavía no te pagó nada</Text>
              <Text style={styles.emptyHint}>Cuando te pague, toca "Registrar pago" y el saldo se actualiza solo.</Text>
            </View>
          ) : (
            payments.data.map(payment => (
              <PaymentCard key={payment.id} payment={payment} localCurrency={localCurrency} />
            ))
          )}
        </View>
      </ScrollView>

      <DebtorFormModal
        visible={debtorFormOpen}
        onClose={() => setDebtorFormOpen(false)}
        debtor={debtor}
        existingNames={debtors.data.map(d => d.name)}
        hasPayments={payments.data.length > 0}
        debtCount={debts.data.length}
        onDeleted={() => router.back()}
      />

      <DebtFormModal
        visible={debtForm.open}
        onClose={() => setDebtForm(prev => ({ ...prev, open: false }))}
        debtorId={debtorId}
        debtorName={debtor.name}
        localCurrency={localCurrency}
        debt={debtForm.debt}
        payments={payments.data}
        debtors={debtors.data}
        onViewDebtor={target => {
          setDebtForm(prev => ({ ...prev, open: false }))
          setTimeout(() => router.push({ pathname: '/debtor', params: { id: String(target.id) } }), 300)
        }}
        onPay={debt => {
          // Un modal a la vez: en iOS el segundo no aparece si el primero todavía se está cerrando.
          setDebtForm(prev => ({ ...prev, open: false }))
          setTimeout(() => openPayment(debt.id), 300)
        }}
      />

      <PaymentFormModal
        visible={paymentForm.open}
        onClose={() => setPaymentForm(prev => ({ ...prev, open: false }))}
        debtorId={debtorId}
        debtorName={debtor.name}
        localCurrency={localCurrency}
        debts={debts.data}
        initialDebtId={paymentForm.debtId}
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
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  editBtnText: { color: '#c4b5fd', fontSize: 13, fontWeight: '600' },
  scrollContent: { padding: 12 },
  summaryCard: { marginBottom: 12 },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryLabel: { color: '#9ca3af', fontSize: 12 },
  callBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phone: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
  track: { height: 8, borderRadius: 4, backgroundColor: '#161D29', overflow: 'hidden', marginTop: 12 },
  fill: { height: '100%', borderRadius: 4 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  summaryRowLabel: { color: '#9ca3af', fontSize: 13 },
  summaryRowValue: { color: '#e5e7eb', fontSize: 13, fontWeight: '600' },
  paid: { color: '#4ade80' },
  overdue: { color: '#f87171' },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  actionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  newDebtBtn: { borderWidth: 1, borderColor: '#a78bfa66', backgroundColor: '#a78bfa1a' },
  newDebtBtnText: { color: '#c4b5fd', fontSize: 14, fontWeight: '600' },
  payBtn: { backgroundColor: '#16a34a' },
  payBtnDisabled: { backgroundColor: '#374151' },
  payBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
  payBtnTextDisabled: { color: '#9ca3af' },
  whatsAppBtn: {
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: -4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#16a34a88',
    backgroundColor: '#16a34a1f',
  },
  whatsAppBtnDisabled: { borderColor: 'rgba(255,255,255,0.10)', backgroundColor: 'transparent' },
  whatsAppBtnText: { color: '#4ade80', fontSize: 14, fontWeight: '600' },
  whatsAppBtnTextDisabled: { color: '#6b7280' },
  collect: { marginBottom: 12 },
  collectSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 2,
  },
  collectLabel: { color: '#9ca3af', fontSize: 13 },
  collectValue: { color: '#e5e7eb', fontSize: 14, fontWeight: '700' },
  collectValueMuted: { color: '#6b7280', fontWeight: '600' },
  whatsAppError: { color: '#f87171', fontSize: 12, textAlign: 'center', marginTop: -8, marginBottom: 12 },
  addPhoneHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: -4,
    marginBottom: 14,
    paddingVertical: 6,
  },
  addPhoneHintText: { color: '#6b7280', fontSize: 12, textDecorationLine: 'underline' },
  listArea: { marginTop: 12 },
  listLoading: { marginTop: 32 },
  filters: { marginBottom: 10 },
  filterEmpty: { color: '#6b7280', fontSize: 13, textAlign: 'center', marginTop: 24 },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, paddingHorizontal: 24, gap: 8 },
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
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyText: { color: '#e5e7eb', fontSize: 15, fontWeight: '600', textAlign: 'center' },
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
