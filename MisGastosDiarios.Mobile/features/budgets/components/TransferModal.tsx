import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { formatMoney as fmt } from '@/features/goals/utils'
import { Budget, budgetsApi } from '../api/budgetsApi'
import { budgetColor, budgetIcon, budgetName } from '../utils/budgetDisplay'

type Props = {
  visible: boolean
  onClose: () => void
  onSaved: () => void
  currencySymbol: string
  /** Cualquier día del mes al que se aplica. */
  month: string
  /** "diciembre". */
  monthLabel: string
  /** Con los montos de ese mes. */
  budgets: Budget[]
  /** Lo gastado de cada presupuesto en ese mes. */
  spentByBudgetId: Map<number, number>
  /** Mover desde este (se elige a cuál). */
  fromId?: number | null
  /** Cubrir este (se elige de cuál). */
  toId?: number | null
  /** Monto con el que abre (p. ej. lo que se excedió). */
  presetAmount?: number | null
}

function parseAmount(text: string): number {
  const n = parseFloat(text.replace(',', '.'))
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0
}

/**
 * Mover presupuesto de una partida a otra solo en un mes (p. ej. este mes comes menos afuera y lo pasas a
 * taxis). El mes siguiente cada una vuelve a su monto.
 */
export function TransferModal({ visible, onClose, onSaved, currencySymbol, month, monthLabel, budgets, spentByBudgetId, fromId, toId, presetAmount }: Props) {
  const [otherId, setOtherId] = useState<number | null>(null)
  const [amountInput, setAmountInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const fixed = budgets.find(b => b.id === (fromId ?? toId)) ?? null
  const movingOut = fromId != null

  useEffect(() => {
    if (!visible) return
    setOtherId(null)
    setAmountInput(presetAmount != null && presetAmount > 0 ? String(Math.round(presetAmount * 100) / 100) : '')
  }, [visible, presetAmount])

  const left = (b: Budget) => b.monthAmount - (spentByBudgetId.get(b.id) ?? 0)

  // Para cubrir, primero las partidas a las que más les sobra.
  const options = useMemo(() => {
    const leftOf = (b: Budget) => b.monthAmount - (spentByBudgetId.get(b.id) ?? 0)
    const others = budgets.filter(b => b.id !== fixed?.id)
    return movingOut ? others : [...others].sort((a, b) => leftOf(b) - leftOf(a))
  }, [budgets, fixed, movingOut, spentByBudgetId])

  const from = movingOut ? fixed : budgets.find(b => b.id === otherId) ?? null
  const to = movingOut ? budgets.find(b => b.id === otherId) ?? null : fixed
  const amount = parseAmount(amountInput)
  const max = from ? from.monthAmount : 0
  const fromLeft = from ? left(from) : 0
  const canSave = !isSaving && !!from && !!to && amount > 0 && amount <= max

  async function handleSave() {
    if (!canSave || !from || !to) return
    setIsSaving(true)
    try {
      await budgetsApi.createTransfer({ fromBudgetId: from.id, toBudgetId: to.id, amount, month })
      onSaved()
      onClose()
    } catch (e) {
      Alert.alert('No se pudo mover', e instanceof Error ? e.message : 'Error al mover el presupuesto')
    } finally {
      setIsSaving(false)
    }
  }

  if (!fixed) return null

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <CategoryIcon icon={budgetIcon(fixed)} color={budgetColor(fixed)} size={28} style={{ marginRight: 10 }} />
            <Text style={styles.title} numberOfLines={1}>
              {movingOut ? `Mover de ${budgetName(fixed)}` : `Cubrir ${budgetName(fixed)}`}
            </Text>
          </View>
          <Text style={styles.help}>
            Solo en {monthLabel}: el mes que viene cada una vuelve a su monto.
          </Text>

          <Text style={styles.fieldLabel}>{movingOut ? '¿A cuál?' : '¿De cuál lo sacas?'}</Text>
          <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
            {options.length === 0 && (
              <Text style={styles.empty}>No tienes otro presupuesto con el que mover.</Text>
            )}
            {options.map(b => {
              const selected = otherId === b.id
              const remaining = left(b)
              return (
                <TouchableOpacity
                  key={b.id}
                  style={[styles.row, selected && styles.rowSelected]}
                  onPress={() => setOtherId(b.id)}
                  activeOpacity={0.7}
                >
                  <CategoryIcon icon={budgetIcon(b)} color={budgetColor(b)} size={24} style={{ marginRight: 10 }} />
                  <Text style={styles.rowName} numberOfLines={1}>{budgetName(b)}</Text>
                  <Text style={[styles.rowLeft, remaining < 0 && { color: '#ef4444' }]}>
                    {remaining >= 0
                      ? `le quedan ${currencySymbol}${fmt(remaining)}`
                      : `excedido ${currencySymbol}${fmt(-remaining)}`}
                  </Text>
                  {selected && <Ionicons name="checkmark-circle" size={18} color="#4ade80" style={{ marginLeft: 6 }} />}
                </TouchableOpacity>
              )
            })}
          </ScrollView>

          <Text style={styles.fieldLabel}>Monto</Text>
          <View style={styles.amountRow}>
            <Text style={styles.currencyPrefix}>{currencySymbol}</Text>
            <TextInput
              style={styles.amountInput}
              value={amountInput}
              onChangeText={setAmountInput}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor="#6b7280"
            />
          </View>
          {from && amount > max && (
            <Text style={styles.warning}>
              De {budgetName(from)} puedes mover hasta {currencySymbol}{fmt(max)} en {monthLabel}.
            </Text>
          )}
          {from && amount <= max && amount > fromLeft && (
            <Text style={styles.warning}>
              {fromLeft > 0
                ? `A ${budgetName(from)} solo le quedan ${currencySymbol}${fmt(fromLeft)} sin gastar: se quedaría excedido.`
                : `${budgetName(from)} ya no tiene nada sin gastar: se quedaría excedido.`}
            </Text>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={isSaving}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]} disabled={!canSave} onPress={handleSave}>
              {isSaving ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.saveText}>Mover</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#1f2937', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40, maxHeight: '92%' },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  title: { color: '#ffffff', fontSize: 18, fontWeight: '700', flex: 1 },
  help: { color: '#9ca3af', fontSize: 13, lineHeight: 18 },
  fieldLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '500', marginBottom: 8, marginTop: 14 },
  list: { maxHeight: 260 },
  empty: { color: '#6b7280', fontSize: 13 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 4,
  },
  rowSelected: { borderColor: '#16a34a', backgroundColor: '#16a34a1a' },
  rowName: { color: '#e5e7eb', fontSize: 14, fontWeight: '500', flex: 1, paddingRight: 8 },
  rowLeft: { color: '#9ca3af', fontSize: 12 },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  currencyPrefix: { color: '#9ca3af', fontSize: 16, marginRight: 6 },
  amountInput: { flex: 1, color: '#e5e7eb', fontSize: 16, paddingVertical: 12 },
  warning: { color: '#fbbf24', fontSize: 12, marginTop: 8 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#374151', alignItems: 'center' },
  cancelText: { color: '#d1d5db', fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#0A84FF', alignItems: 'center' },
  saveBtnDisabled: { backgroundColor: '#374151' },
  saveText: { color: '#ffffff', fontWeight: '600' },
})
