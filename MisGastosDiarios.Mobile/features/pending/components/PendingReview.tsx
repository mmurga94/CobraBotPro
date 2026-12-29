import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { money } from '@/features/analysis/utils/format'
import {
  ConsumptionDebtModal,
  DebtConsumption,
  DebtSplitPlan,
} from '@/features/debts/components/ConsumptionDebtModal'
import { joinNames, parseAmount, toCents } from '@/features/debts/utils'
import { ExpenseCardDeck } from '@/features/expenses/components/ExpenseCardDeck'
import { EditableExpenseRow } from '@/features/expenses/types'
import { dismissPendingNotifications } from '@/features/notifications/pendingActions'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'
import { usePendingExpenses } from '../hooks/usePendingExpenses'
import { notifyPendingChanged } from '../pendingStore'
import { resolvePending } from '../resolvePending'
import { ConfirmPendingExpenseDto, PendingExpense } from '../types'
import { PendingEmailModal } from './PendingEmailModal'

/** El consumo tal como lo trae la notificación (lo arma BankEmailIngestor en el backend). */
export type PendingExpenseSeed = Pick<
  PendingExpense,
  | 'id' | 'description' | 'amount' | 'date' | 'currency' | 'detail' | 'isDuplicate'
  | 'suggestedCategoryId' | 'paymentMethodId' | 'time' | 'hasEmail'
>

type Props = {
  /** Id del consumo de la push que abrió la revisión: su card va primero. */
  focusId?: string
  /** El consumo que trajo la notificación: su card se muestra al instante, sin esperar la lista. */
  seed?: PendingExpenseSeed
  /** Se llama cuando se procesó la última card. */
  onFinish: () => void
  /** Barra superior (flecha atrás + título); con cards va en la misma fila que el progreso. */
  onBack?: () => void
  title?: string
}

function toRow(p: PendingExpenseSeed): EditableExpenseRow {
  return {
    id: String(p.id),
    description: p.description,
    amount: String(p.amount),
    date: p.date.slice(0, 10),
    // "14:32:00" → "14:32"
    time: p.time ? p.time.slice(0, 5) : undefined,
    hasEmail: !!p.hasEmail,
    currency: p.currency,
    categoryId: p.suggestedCategoryId ? String(p.suggestedCategoryId) : '',
    selected: true,
    detail: p.detail ?? '',
    tagIds: [],
    paymentMethodId: p.paymentMethodId ? String(p.paymentMethodId) : '',
    isDuplicate: p.isDuplicate,
    isAutoCategory: !!p.suggestedCategoryId,
  }
}

function toConfirmDto(row: EditableExpenseRow): ConfirmPendingExpenseDto {
  return {
    categoryId: row.categoryId ? parseInt(row.categoryId) : undefined,
    amount: parseFloat(row.amount) || 0,
    description: row.description.trim(),
    date: new Date(row.date + 'T00:00:00').toISOString(),
    detail: row.detail.trim() || undefined,
    // 0 y no undefined: sin definir, el backend deja el que vino en el correo.
    paymentMethodId: row.paymentMethodId ? parseInt(row.paymentMethodId) : 0,
  }
}

/**
 * Revisión de los consumos detectados en el correo del banco. Reutiliza el mismo mazo de cards
 * que la importación por foto: acá el usuario solo elige categoría y guarda.
 */
export function PendingReview({ focusId, seed, onFinish, onBack, title }: Props) {
  const { localCurrency } = useUserSettings()
  const { data, isLoading, error, refetch } = usePendingExpenses()

  const rows = useMemo<EditableExpenseRow[]>(() => {
    const mapped = data.map(toRow)
    const focused = mapped.find(r => r.id === focusId)
    return focused ? [focused, ...mapped.filter(r => r !== focused)] : mapped
  }, [data, focusId])

  // La cola se congela al primer load: si llega una push mientras el usuario está revisando,
  // no queremos reiniciar el mazo y hacerle perder su lugar. Si se abrió desde una notificación,
  // arranca solo con ese consumo (sin esperar al servidor) y al terminarlo sigue con el resto.
  const [deckRows, setDeckRows] = useState<EditableExpenseRow[] | null>(() => (seed ? [toRow(seed)] : null))
  const [showingSeed, setShowingSeed] = useState(!!seed)
  // Se resolvió el de la notificación antes de que llegara la lista: falta saber si hay más.
  const [waitingForRest, setWaitingForRest] = useState(false)
  const resolvedIds = useRef(new Set<string>())
  // Los que se saltaron: siguen pendientes y en esta revisión van al final.
  const skippedIds = useRef(new Set<string>())
  const [emailOf, setEmailOf] = useState<number | null>(null)
  // "Me lo deben": el consumo que se está anotando como deuda y cómo pasar a la card siguiente.
  const [debtTarget, setDebtTarget] = useState<{ row: EditableExpenseRow; advance: () => void } | null>(null)
  const [debtOpen, setDebtOpen] = useState(false)
  // Repartos a medias (deudas ya anotadas de consumos que todavía no salieron de la lista): al reintentar no se
  // duplican.
  const splitPlans = useRef(new Map<string, DebtSplitPlan>())

  useEffect(() => {
    if (deckRows === null && !waitingForRest && !isLoading && !error) setDeckRows(rows)
  }, [deckRows, waitingForRest, isLoading, error, rows])

  useEffect(() => {
    if (!waitingForRest || isLoading) return
    setWaitingForRest(false)
    showRestOrFinish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingForRest, isLoading])

  // El consumo de la notificación ya no está pendiente (se resolvió en otro lado): se pasa a la cola real.
  useEffect(() => {
    if (!seed || !showingSeed || isLoading || error) return
    const seedId = String(seed.id)
    if (resolvedIds.current.has(seedId) || data.some(p => String(p.id) === seedId)) return
    setShowingSeed(false)
    setDeckRows(rows)
  }, [seed, showingSeed, isLoading, error, data, rows])

  // Guardar y Descartar no esperan la respuesta: se pasa a la card siguiente y, si falla, el consumo vuelve a los
  // pendientes (la lista, el badge y el banner de Gastos).
  function resolve(row: EditableExpenseRow, dto: ConfirmPendingExpenseDto | null) {
    resolvedIds.current.add(row.id)
    void dismissPendingNotifications(Number(row.id))
    resolvePending(Number(row.id), dto).catch(() => { resolvedIds.current.delete(row.id) })
  }

  function handleSkip(row: EditableExpenseRow) {
    skippedIds.current.add(row.id)
  }

  function handleMarkAsDebt(row: EditableExpenseRow, advance: () => void) {
    setDebtTarget({ row, advance })
    setDebtOpen(true)
  }

  function toDebtConsumption(row: EditableExpenseRow): DebtConsumption {
    return {
      id: row.id,
      description: row.description,
      amount: parseAmount(row.amount),
      // La del correo: el backend guarda el gasto con esa moneda aunque en la card se haya cambiado.
      currency: deckRows?.find(r => r.id === row.id)?.currency ?? row.currency,
      hasCategory: !!row.categoryId,
    }
  }

  // Las deudas ya quedaron anotadas: la parte del usuario es su gasto; sin parte, el consumo se descarta.
  async function resolveAsDebt(row: EditableExpenseRow, plan: DebtSplitPlan) {
    if (plan.mine > 0) {
      const dto = toConfirmDto(row)
      const owed = plan.parts.reduce((sum, p) => sum + toCents(p.amount), 0) / 100
      const verb = plan.parts.length === 1 ? 'debe' : 'deben'
      await resolvePending(Number(row.id), {
        ...dto,
        amount: plan.mine,
        // Para que se entienda por qué el gasto es menos que el consumo del banco (el detalle admite 200).
        detail: dto.detail
          ?? `${money(owed, localCurrency)} te lo ${verb} ${joinNames(plan.parts.map(p => p.debtorName))}`.slice(0, 200),
      })
    } else {
      await resolvePending(Number(row.id), null)
    }
    resolvedIds.current.add(row.id)
    splitPlans.current.delete(row.id)
    void dismissPendingNotifications(Number(row.id))
  }

  function handleFinish() {
    if (showingSeed && isLoading && data.length === 0) {
      setDeckRows(null)
      setWaitingForRest(true)
      return
    }
    showRestOrFinish()
  }

  function showRestOrFinish() {
    if (showingSeed) {
      const unresolved = rows.filter(r => !resolvedIds.current.has(r.id))
      const notSkipped = unresolved.filter(r => !skippedIds.current.has(r.id))
      // Si solo quedan los saltados (p. ej. el de la notificación), se termina: siguen pendientes.
      if (notSkipped.length > 0) {
        setShowingSeed(false)
        setDeckRows([...notSkipped, ...unresolved.filter(r => skippedIds.current.has(r.id))])
        return
      }
    }
    notifyPendingChanged()
    onFinish()
  }

  if (deckRows?.length) {
    return (
      <>
        <ExpenseCardDeck
          rows={deckRows}
          localCurrency={localCurrency}
          onSave={row => resolve(row, toConfirmDto(row))}
          onDiscard={row => resolve(row, null)}
          onFinish={handleFinish}
          onBack={onBack}
          title={title}
          onMarkAsDebt={handleMarkAsDebt}
          onSkip={handleSkip}
          onViewEmail={row => setEmailOf(Number(row.id))}
        />
        <PendingEmailModal pendingExpenseId={emailOf} onClose={() => setEmailOf(null)} />
        {/* Se monta al primer "Me lo deben": recién ahí pide la lista de deudores. */}
        {debtTarget && (
          <ConsumptionDebtModal
            visible={debtOpen}
            onClose={() => setDebtOpen(false)}
            consumption={toDebtConsumption(debtTarget.row)}
            localCurrency={localCurrency}
            plan={splitPlans.current.get(debtTarget.row.id)}
            onProgress={plan => splitPlans.current.set(debtTarget.row.id, plan)}
            onResolve={plan => resolveAsDebt(debtTarget.row, plan)}
            onDone={() => {
              setDebtOpen(false)
              // La card siguiente, cuando el modal ya bajó: en iOS no conviven las dos animaciones.
              setTimeout(debtTarget.advance, 300)
            }}
          />
        )}
      </>
    )
  }

  return (
    <>
      {onBack && (
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={22} color="#94a3b8" />
          </TouchableOpacity>
          {title && <Text style={styles.title} numberOfLines={1}>{title}</Text>}
        </View>
      )}
      <View style={styles.centered}>
        {deckRows === null && !error ? (
          <ActivityIndicator color="#a78bfa" />
        ) : deckRows === null ? (
          <>
            <Text style={styles.emptyText}>No se pudieron cargar los consumos.</Text>
            <TouchableOpacity onPress={refetch} style={styles.retryBtn} activeOpacity={0.7}>
              <Text style={styles.retryBtnText}>Reintentar</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Ionicons name="checkmark-done-outline" size={44} color="#10b981" />
            <Text style={styles.emptyText}>No tienes consumos por revisar.</Text>
          </>
        )}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 10, paddingRight: 20, paddingTop: 8 },
  backBtn: { padding: 6 },
  title: { flexShrink: 1, color: '#e5e7eb', fontSize: 16, fontWeight: '700' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  emptyText: { color: '#9ca3af', fontSize: 15, textAlign: 'center' },
  retryBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
  },
  retryBtnText: { color: '#d1d5db', fontSize: 14, fontWeight: '600' },
})
