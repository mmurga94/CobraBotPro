import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { ExpenseCardDeck } from '@/features/expenses/components/ExpenseCardDeck'
import { notifyExpensesChanged } from '@/features/expenses/expensesStore'
import { EditableExpenseRow } from '@/features/expenses/types'
import { usePendingExpenses } from '@/features/pending/hooks/usePendingExpenses'
import { pendingExpensesApi } from '@/features/pending/api/pendingExpensesApi'
import { notifyPendingChanged } from '@/features/pending/pendingStore'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

/**
 * Revisión de los consumos detectados en el correo del banco. Reutiliza el mismo mazo de cards
 * que la importación por foto: acá el usuario solo elige categoría y guarda.
 */
export default function PendingScreen() {
  const router = useRouter()
  const { localCurrency } = useUserSettings()
  const { data, isLoading, error, refetch } = usePendingExpenses()

  const rows = useMemo<EditableExpenseRow[]>(
    () => data.map(p => ({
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
      isAutoCategory: !!p.suggestedCategoryId,
    })),
    [data],
  )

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
  }

  async function handleDiscard(row: EditableExpenseRow) {
    await pendingExpensesApi.discard(Number(row.id))
  }

  function handleFinish() {
    notifyPendingChanged()
    router.back()
  }

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.flex}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={22} color="#94a3b8" />
          </TouchableOpacity>
          <Text style={styles.title}>Consumos por revisar</Text>
          <View style={{ width: 34 }} />
        </View>

        {isLoading || (deckRows === null && !error) ? (
          <View style={styles.centered}>
            <ActivityIndicator color="#a78bfa" />
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Text style={styles.emptyText}>No se pudieron cargar los consumos.</Text>
            <TouchableOpacity onPress={refetch} style={styles.retryBtn} activeOpacity={0.7}>
              <Text style={styles.retryBtnText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : (deckRows?.length ?? 0) === 0 ? (
          <View style={styles.centered}>
            <Ionicons name="checkmark-done-outline" size={44} color="#10b981" />
            <Text style={styles.emptyText}>No tienes consumos por revisar.</Text>
          </View>
        ) : (
          <ExpenseCardDeck
            rows={deckRows!}
            localCurrency={localCurrency}
            onSave={handleSave}
            onDiscard={handleDiscard}
            onFinish={handleFinish}
          />
        )}
      </SafeAreaView>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: 'transparent' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  iconBtn: { padding: 6 },
  title: { color: '#e5e7eb', fontSize: 16, fontWeight: '700' },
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
