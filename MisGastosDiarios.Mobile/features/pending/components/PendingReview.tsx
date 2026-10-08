import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { ExpenseCardDeck } from '@/features/expenses/components/ExpenseCardDeck'
import { notifyExpensesChanged } from '@/features/expenses/expensesStore'
import { EditableExpenseRow } from '@/features/expenses/types'
import { dismissPendingNotifications } from '@/features/notifications/pendingActions'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'
import { pendingExpensesApi } from '../api/pendingExpensesApi'
import { usePendingExpenses } from '../hooks/usePendingExpenses'
import { notifyPendingChanged } from '../pendingStore'
import { PendingExpense } from '../types'

/** El consumo tal como lo trae la notificación (lo arma BankEmailIngestor en el backend). */
export type PendingExpenseSeed = Pick<
  PendingExpense,
  | 'id' | 'description' | 'amount' | 'date' | 'currency' | 'detail' | 'isDuplicate' | 'posibleDuplicateExpense'
  | 'suggestedCategoryId' | 'paymentMethodId'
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
    currency: p.currency,
    categoryId: p.suggestedCategoryId ? String(p.suggestedCategoryId) : '',
    selected: true,
    detail: p.detail ?? '',
    tagIds: [],
    paymentMethodId: p.paymentMethodId ? String(p.paymentMethodId) : '',
    isDuplicate: p.isDuplicate,
    posibleDuplicateExpense: p.posibleDuplicateExpense ?? undefined,
    isAutoCategory: !!p.suggestedCategoryId,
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
  const resolvedIds = useRef(new Set<string>())

  useEffect(() => {
    if (deckRows === null && !isLoading && !error) setDeckRows(rows)
  }, [deckRows, isLoading, error, rows])

  // El consumo de la notificación ya no está pendiente (se resolvió en otro lado): se pasa a la cola real.
  useEffect(() => {
    if (!seed || !showingSeed || isLoading || error) return
    const seedId = String(seed.id)
    if (resolvedIds.current.has(seedId) || data.some(p => String(p.id) === seedId)) return
    setShowingSeed(false)
    setDeckRows(rows)
  }, [seed, showingSeed, isLoading, error, data, rows])

  async function handleSave(row: EditableExpenseRow) {
    await pendingExpensesApi.confirm(Number(row.id), {
      categoryId: row.categoryId ? parseInt(row.categoryId) : undefined,
      amount: parseFloat(row.amount) || 0,
      description: row.description.trim(),
      date: new Date(row.date + 'T00:00:00').toISOString(),
      detail: row.detail.trim() || undefined,
      // 0 y no undefined: sin definir, el backend deja el que vino en el correo.
      paymentMethodId: row.paymentMethodId ? parseInt(row.paymentMethodId) : 0,
    })
    resolvedIds.current.add(row.id)
    notifyExpensesChanged()
    void dismissPendingNotifications(Number(row.id))
  }

  async function handleDiscard(row: EditableExpenseRow) {
    await pendingExpensesApi.discard(Number(row.id))
    resolvedIds.current.add(row.id)
    void dismissPendingNotifications(Number(row.id))
  }

  function handleFinish() {
    if (showingSeed) {
      const rest = rows.filter(r => !resolvedIds.current.has(r.id))
      if (rest.length > 0) {
        setShowingSeed(false)
        setDeckRows(rest)
        return
      }
    }
    notifyPendingChanged()
    onFinish()
  }

  if (deckRows?.length) {
    return (
      <ExpenseCardDeck
        rows={deckRows}
        localCurrency={localCurrency}
        onSave={handleSave}
        onDiscard={handleDiscard}
        onFinish={handleFinish}
        onBack={onBack}
        title={title}
      />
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
