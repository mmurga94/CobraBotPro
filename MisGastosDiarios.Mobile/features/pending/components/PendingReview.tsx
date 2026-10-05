import { useEffect, useMemo, useState } from 'react'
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

type Props = {
  /** Id del consumo de la push que abrió la revisión: su card va primero. */
  focusId?: string
  /** Se llama cuando se procesó la última card. */
  onFinish: () => void
}

/**
 * Revisión de los consumos detectados en el correo del banco. Reutiliza el mismo mazo de cards
 * que la importación por foto: acá el usuario solo elige categoría y guarda. La usan la pantalla
 * /pending y la revisión rápida que abre la push (QuickReviewApp).
 */
export function PendingReview({ focusId, onFinish }: Props) {
  const { localCurrency } = useUserSettings()
  const { data, isLoading, error, refetch } = usePendingExpenses()

  const rows = useMemo<EditableExpenseRow[]>(() => {
    const mapped = data.map<EditableExpenseRow>(p => ({
      id: String(p.id),
      description: p.description,
      amount: String(p.amount),
      date: p.date.slice(0, 10),
      currency: p.currency,
      categoryId: p.suggestedCategoryId ? String(p.suggestedCategoryId) : '',
      selected: true,
      detail: p.detail ?? '',
      tagIds: [],
      isDuplicate: p.isDuplicate,
      posibleDuplicateExpense: p.posibleDuplicateExpense,
      isAutoCategory: !!p.suggestedCategoryId,
    }))
    const focused = mapped.find(r => r.id === focusId)
    return focused ? [focused, ...mapped.filter(r => r !== focused)] : mapped
  }, [data, focusId])

  // La cola se congela al primer load: si llega una push mientras el usuario está revisando,
  // no queremos reiniciar el mazo y hacerle perder su lugar.
  const [deckRows, setDeckRows] = useState<EditableExpenseRow[] | null>(null)
  useEffect(() => {
    if (deckRows === null && !isLoading && !error) setDeckRows(rows)
  }, [deckRows, isLoading, error, rows])

  async function handleSave(row: EditableExpenseRow) {
    await pendingExpensesApi.confirm(Number(row.id), {
      categoryId: row.categoryId ? parseInt(row.categoryId) : undefined,
      amount: parseFloat(row.amount) || 0,
      description: row.description.trim(),
      date: new Date(row.date + 'T00:00:00').toISOString(),
      detail: row.detail.trim() || undefined,
    })
    notifyExpensesChanged()
    void dismissPendingNotifications(Number(row.id))
  }

  async function handleDiscard(row: EditableExpenseRow) {
    await pendingExpensesApi.discard(Number(row.id))
    void dismissPendingNotifications(Number(row.id))
  }

  function handleFinish() {
    notifyPendingChanged()
    onFinish()
  }

  if (isLoading || (deckRows === null && !error)) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#a78bfa" />
      </View>
    )
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>No se pudieron cargar los consumos.</Text>
        <TouchableOpacity onPress={refetch} style={styles.retryBtn} activeOpacity={0.7}>
          <Text style={styles.retryBtnText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    )
  }

  if (!deckRows?.length) {
    return (
      <View style={styles.centered}>
        <Ionicons name="checkmark-done-outline" size={44} color="#10b981" />
        <Text style={styles.emptyText}>No tienes consumos por revisar.</Text>
      </View>
    )
  }

  return (
    <ExpenseCardDeck
      rows={deckRows}
      localCurrency={localCurrency}
      onSave={handleSave}
      onDiscard={handleDiscard}
      onFinish={handleFinish}
    />
  )
}

const styles = StyleSheet.create({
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
