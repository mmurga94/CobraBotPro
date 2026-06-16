import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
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
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { Budget } from '../api/budgetsApi'
import { useCreateBudget } from '../hooks/useCreateBudget'
import { useUpdateBudget } from '../hooks/useUpdateBudget'

type Props = {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
  currencySymbol: string
  categories: ExpenseCategory[]
  existingCategoryIds: number[]
  /** Presente = modo editar (solo se cambia el monto). */
  budget?: Budget | null
  /** Presente = modo crear para una categoría fija (sin elegir de la lista). */
  presetCategory?: ExpenseCategory | null
}

export function BudgetFormModal({ visible, onClose, onSuccess, currencySymbol, categories, existingCategoryIds, budget, presetCategory }: Props) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)
  const [amountText, setAmountText] = useState('')

  const { createBudget, isLoading: isCreating } = useCreateBudget()
  const { updateBudget, isLoading: isUpdating } = useUpdateBudget()
  const isLoading = isCreating || isUpdating

  const isEdit = !!budget
  const isPreset = !budget && !!presetCategory
  const availableCategories = categories.filter(c => !existingCategoryIds.includes(c.id))
  const amount = parseFloat(amountText.replace(',', '.'))
  const canSave = !isLoading && amount > 0 && (isEdit || isPreset || selectedCategoryId != null)

  useEffect(() => {
    if (!visible) return
    setSelectedCategoryId(null)
    setAmountText(budget ? String(budget.amount) : '')
  }, [visible, budget])

  function handleSave() {
    if (!canSave) return
    if (budget) updateBudget({ id: budget.id, amount }, onSuccess)
    else if (presetCategory) createBudget({ categoryId: presetCategory.id, amount }, onSuccess)
    else createBudget({ categoryId: selectedCategoryId!, amount }, onSuccess)
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <Text style={styles.title}>{isEdit ? 'Editar presupuesto' : 'Nuevo presupuesto'}</Text>

          {isEdit ? (
            <View style={styles.fixedCategoryRow}>
              <CategoryIcon icon={budget!.categoryIcon ?? 'pricetag'} color={budget!.categoryColor ?? '#6366f1'} size={28} style={{ marginRight: 10 }} />
              <Text style={styles.fixedCategoryName}>{budget!.categoryName ?? ''}</Text>
            </View>
          ) : isPreset ? (
            <View style={styles.fixedCategoryRow}>
              <CategoryIcon icon={presetCategory!.icon} color={presetCategory!.color} size={28} style={{ marginRight: 10 }} />
              <Text style={styles.fixedCategoryName}>{presetCategory!.name}</Text>
            </View>
          ) : (
            <>
              <Text style={styles.fieldLabel}>Categoría</Text>
              {availableCategories.length === 0 ? (
                <Text style={styles.emptyCategories}>Todas tus categorías ya tienen presupuesto.</Text>
              ) : (
                <ScrollView style={styles.categoryList} keyboardShouldPersistTaps="handled">
                  {availableCategories.map(cat => {
                    const selected = selectedCategoryId === cat.id
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        style={[styles.categoryRow, selected && styles.categoryRowSelected]}
                        onPress={() => setSelectedCategoryId(cat.id)}
                        activeOpacity={0.7}
                      >
                        <CategoryIcon icon={cat.icon} color={cat.color} size={26} style={{ marginRight: 10 }} />
                        <Text style={styles.categoryName} numberOfLines={1}>{cat.name}</Text>
                        {selected && <Ionicons name="checkmark-circle" size={20} color="#4ade80" />}
                      </TouchableOpacity>
                    )
                  })}
                </ScrollView>
              )}
            </>
          )}

          <Text style={styles.fieldLabel}>Monto mensual</Text>
          <View style={styles.amountRow}>
            <Text style={styles.currencyPrefix}>{currencySymbol}</Text>
            <TextInput
              style={styles.amountInput}
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor="#6b7280"
            />
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={isLoading}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
              disabled={!canSave}
              onPress={handleSave}
            >
              {isLoading ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.saveText}>Guardar</Text>}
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
  title: { color: '#ffffff', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  fieldLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '500', marginBottom: 8, marginTop: 4 },
  categoryList: { maxHeight: 240, marginBottom: 8 },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 4,
  },
  categoryRowSelected: { borderColor: '#16a34a', backgroundColor: '#16a34a1a' },
  categoryName: { color: '#e5e7eb', fontSize: 14, fontWeight: '500', flex: 1 },
  emptyCategories: { color: '#6b7280', fontSize: 13, marginBottom: 8 },
  fixedCategoryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, marginBottom: 4 },
  fixedCategoryName: { color: '#e5e7eb', fontSize: 15, fontWeight: '600' },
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
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#374151', alignItems: 'center' },
  cancelText: { color: '#d1d5db', fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#16a34a', alignItems: 'center' },
  saveBtnDisabled: { backgroundColor: '#374151' },
  saveText: { color: '#ffffff', fontWeight: '600' },
})
