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
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'
import { ExpenseSuperCategory } from '@/features/expenses/api/expenseSuperCategoriesApi'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { Budget, budgetsApi } from '../api/budgetsApi'

type Props = {
  visible: boolean
  onClose: () => void
  onSaved: () => void
  currencySymbol: string
  superCategory: ExpenseSuperCategory | null
  categories: ExpenseCategory[]
  budgets: Budget[]
}

function parseAmount(text: string): number {
  const n = parseFloat(text.replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function BudgetGroupModal({ visible, onClose, onSaved, currencySymbol, superCategory, categories, budgets }: Props) {
  const [superAmountText, setSuperAmountText] = useState('')
  const [childAmounts, setChildAmounts] = useState<Record<number, string>>({})
  const [isSaving, setIsSaving] = useState(false)

  const children = useMemo(
    () => (superCategory ? categories.filter(c => c.superCategoryId === superCategory.id) : []),
    [categories, superCategory],
  )

  const existingSuperBudget = useMemo(
    () => (superCategory ? budgets.find(b => b.superCategoryId === superCategory.id) ?? null : null),
    [budgets, superCategory],
  )

  const existingChildBudgets = useMemo(() => {
    const map = new Map<number, Budget>()
    for (const b of budgets) if (b.categoryId != null) map.set(b.categoryId, b)
    return map
  }, [budgets])

  useEffect(() => {
    if (!visible || !superCategory) return
    setSuperAmountText(existingSuperBudget ? String(existingSuperBudget.amount) : '')
    const initial: Record<number, string> = {}
    for (const c of children) {
      const b = existingChildBudgets.get(c.id)
      if (b) initial[c.id] = String(b.amount)
    }
    setChildAmounts(initial)
  }, [visible, superCategory, existingSuperBudget, existingChildBudgets, children])

  const superAmount = parseAmount(superAmountText)
  const childSum = children.reduce((sum, c) => sum + parseAmount(childAmounts[c.id] ?? ''), 0)
  const overWarning = superAmount > 0 && childSum > superAmount

  async function handleSave() {
    if (!superCategory || isSaving) return
    setIsSaving(true)
    try {
      const ops: Promise<unknown>[] = []

      // Total de la super
      const desiredSuper = superAmount > 0 ? superAmount : null
      if (desiredSuper != null && !existingSuperBudget)
        ops.push(budgetsApi.createBudget({ superCategoryId: superCategory.id, amount: desiredSuper }))
      else if (desiredSuper != null && existingSuperBudget && existingSuperBudget.amount !== desiredSuper)
        ops.push(budgetsApi.updateBudget({ id: existingSuperBudget.id, amount: desiredSuper }))
      else if (desiredSuper == null && existingSuperBudget)
        ops.push(budgetsApi.deleteBudget(existingSuperBudget.id))

      // Sub-metas de las hijas
      for (const c of children) {
        const desired = parseAmount(childAmounts[c.id] ?? '')
        const existing = existingChildBudgets.get(c.id)
        if (desired > 0 && !existing)
          ops.push(budgetsApi.createBudget({ categoryId: c.id, amount: desired }))
        else if (desired > 0 && existing && existing.amount !== desired)
          ops.push(budgetsApi.updateBudget({ id: existing.id, amount: desired }))
        else if (desired === 0 && existing)
          ops.push(budgetsApi.deleteBudget(existing.id))
      }

      await Promise.all(ops)
      onSaved()
      onClose()
    } catch (e) {
      Alert.alert('No se pudo guardar', e instanceof Error ? e.message : 'Error al guardar el presupuesto')
    } finally {
      setIsSaving(false)
    }
  }

  if (!superCategory) return null

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <CategoryIcon icon={superCategory.icon} color={superCategory.color} size={28} style={{ marginRight: 10 }} />
            <Text style={styles.title}>{superCategory.name}</Text>
          </View>

          <Text style={styles.fieldLabel}>Total de {superCategory.name}</Text>
          <View style={styles.amountRow}>
            <Text style={styles.currencyPrefix}>{currencySymbol}</Text>
            <TextInput
              style={styles.amountInput}
              value={superAmountText}
              onChangeText={setSuperAmountText}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor="#6b7280"
            />
          </View>

          {overWarning && (
            <View style={styles.warningRow}>
              <Ionicons name="alert-circle-outline" size={16} color="#fbbf24" />
              <Text style={styles.warningText}>
                Tus categorías suman más que el total de {superCategory.name}.
              </Text>
            </View>
          )}

          {children.length > 0 && (
            <>
              <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Categorías</Text>
              <ScrollView style={styles.childList} keyboardShouldPersistTaps="handled">
                {children.map(c => (
                  <View key={c.id} style={styles.childRow}>
                    <CategoryIcon icon={c.icon} color={c.color} size={22} style={{ marginRight: 8 }} />
                    <Text style={styles.childName} numberOfLines={1}>{c.name}</Text>
                    <View style={styles.childAmountRow}>
                      <Text style={styles.currencyPrefixSmall}>{currencySymbol}</Text>
                      <TextInput
                        style={styles.childAmountInput}
                        value={childAmounts[c.id] ?? ''}
                        onChangeText={t => setChildAmounts(prev => ({ ...prev, [c.id]: t }))}
                        keyboardType="decimal-pad"
                        placeholder="0.00"
                        placeholderTextColor="#6b7280"
                      />
                    </View>
                  </View>
                ))}
              </ScrollView>
            </>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={isSaving}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]} disabled={isSaving} onPress={handleSave}>
              {isSaving ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.saveText}>Guardar</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#1f2937', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  title: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
  fieldLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '500', marginBottom: 8, marginTop: 4 },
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
  warningRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  warningText: { color: '#fbbf24', fontSize: 12, flex: 1 },
  childList: { maxHeight: 260 },
  childRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  childName: { color: '#e5e7eb', fontSize: 14, fontWeight: '500', flex: 1, paddingRight: 8 },
  childAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 10,
    width: 120,
  },
  currencyPrefixSmall: { color: '#9ca3af', fontSize: 14, marginRight: 4 },
  childAmountInput: { flex: 1, color: '#e5e7eb', fontSize: 14, paddingVertical: 8, textAlign: 'right' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#374151', alignItems: 'center' },
  cancelText: { color: '#d1d5db', fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#16a34a', alignItems: 'center' },
  saveBtnDisabled: { opacity: 0.6 },
  saveText: { color: '#ffffff', fontWeight: '600' },
})
