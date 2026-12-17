import { useEffect, useMemo, useState } from 'react'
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
import { formatMoney as fmt } from '@/features/goals/utils'
import { Budget, BudgetKind } from '../api/budgetsApi'
import { useCreateBudget } from '../hooks/useCreateBudget'
import { useUpdateBudget } from '../hooks/useUpdateBudget'
import { averageOf, useBudgetAverages } from '../hooks/useBudgetAverages'
import { budgetColor, budgetIcon, budgetName, POOL_COLOR, POOL_ICON, suggestedWeekly } from '../utils/budgetDisplay'

type Props = {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
  currencySymbol: string
  categories: ExpenseCategory[]
  /** Categorías que ya tienen su propio presupuesto o están en un fondo compartido: no se ofrecen. */
  existingCategoryIds: number[]
  /** Presente = modo editar (de una categoría o de un fondo compartido). */
  budget?: Budget | null
  /** Presente = modo crear para una categoría fija (sin elegir de la lista). */
  presetCategory?: ExpenseCategory | null
  /** Crear un fondo compartido: varias categorías con un solo monto. */
  pool?: boolean
  /** Todos los presupuestos: para avisar si la super categoría fija pasa a variable. */
  budgets?: Budget[]
}

function parseAmount(text: string): number {
  const n = parseFloat(text.replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

/** Sin ceros de más: 420 y no 420.00, para que se pueda seguir escribiendo. */
function amountText(n: number): string {
  return String(Math.round(n * 100) / 100)
}

export function BudgetFormModal({ visible, onClose, onSuccess, currencySymbol, categories, existingCategoryIds, budget, presetCategory, pool, budgets }: Props) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)
  const [poolCategoryIds, setPoolCategoryIds] = useState<number[]>([])
  const [poolName, setPoolName] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [kind, setKind] = useState<BudgetKind>('Variable')
  const [weeklyInput, setWeeklyInput] = useState('')

  const { createBudget, isLoading: isCreating } = useCreateBudget()
  const { updateBudget, isLoading: isUpdating } = useUpdateBudget()
  const isLoading = isCreating || isUpdating
  const averages = useBudgetAverages(visible)

  const isEdit = !!budget
  const isPool = budget ? budget.isPool : !!pool
  const isPreset = !budget && !!presetCategory && !isPool

  useEffect(() => {
    if (!visible) return
    setSelectedCategoryId(null)
    setPoolCategoryIds(budget?.isPool ? budget.categoryIds : [])
    setPoolName(budget?.isPool ? budget.name ?? '' : '')
    setAmountInput(budget ? amountText(budget.amount) : '')
    setKind(budget?.kind ?? 'Variable')
    setWeeklyInput(budget?.weeklyAmount != null ? amountText(budget.weeklyAmount) : '')
  }, [visible, budget])

  const availableCategories = categories.filter(c => !existingCategoryIds.includes(c.id))
  // Un fondo puede tener las suyas y las que no tienen presupuesto propio ni están en otro fondo.
  const poolOptions = useMemo(
    () => categories.filter(c => budget?.categoryIds.includes(c.id) || !existingCategoryIds.includes(c.id)),
    [categories, existingCategoryIds, budget],
  )
  // Las categorías de un fondo son de la misma super categoría (o todas sin super).
  const poolSuperId = poolCategoryIds.length > 0
    ? categories.find(c => c.id === poolCategoryIds[0])?.superCategoryId ?? null
    : undefined

  const amount = parseAmount(amountInput)
  const weekly = weeklyInput.trim() ? parseAmount(weeklyInput) : null
  const weeklyValid = kind === 'Fixed' || weekly == null || weekly > 0
  const targetChosen = isEdit || isPreset || (isPool ? true : selectedCategoryId != null)
  const poolValid = !isPool || (poolName.trim().length > 0 && poolCategoryIds.length > 0)
  const canSave = !isLoading && amount > 0 && weeklyValid && targetChosen && poolValid

  const averageCategoryIds = isPool
    ? poolCategoryIds
    : budget?.categoryId != null
      ? [budget.categoryId]
      : presetCategory
        ? [presetCategory.id]
        : selectedCategoryId != null ? [selectedCategoryId] : []
  const average = averageOf(averages, averageCategoryIds)

  // Una super categoría es fija solo si todo lo de adentro lo es: si esta pasa a variable, su super también.
  const targetSuperId = averageCategoryIds.length > 0
    ? categories.find(c => c.id === averageCategoryIds[0])?.superCategoryId ?? null
    : null
  const fixedSuper = targetSuperId != null
    ? budgets?.find(b => b.superCategoryId === targetSuperId && b.kind === 'Fixed') ?? null
    : null
  const suggestion = amount > 0 ? suggestedWeekly(amount) : null

  function togglePoolCategory(id: number) {
    setPoolCategoryIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  function handleSave() {
    if (!canSave) return
    const weeklyAmount = kind === 'Variable' ? weekly : null
    if (budget) {
      updateBudget({
        id: budget.id,
        amount,
        kind,
        weeklyAmount,
        ...(budget.isPool ? { name: poolName.trim(), categoryIds: poolCategoryIds } : {}),
      }, onSuccess)
    } else if (isPool) {
      createBudget({ categoryIds: poolCategoryIds, name: poolName.trim(), amount, kind, weeklyAmount }, onSuccess)
    } else {
      const categoryId = presetCategory ? presetCategory.id : selectedCategoryId!
      createBudget({ categoryId, amount, kind, weeklyAmount }, onSuccess)
    }
  }

  const title = isEdit
    ? 'Editar presupuesto'
    : isPool ? 'Nuevo fondo compartido' : 'Nuevo presupuesto'

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            {isPool ? (
              <>
                {!isEdit && (
                  <Text style={styles.help}>
                    Varias categorías gastan de un solo monto, como comida afuera y salidas: si un mes sales más y
                    comes menos afuera, no te pasas.
                  </Text>
                )}
                <Text style={styles.fieldLabel}>Nombre</Text>
                <View style={styles.inputRow}>
                  <CategoryIcon icon={budget ? budgetIcon(budget) : POOL_ICON} color={budget ? budgetColor(budget) : POOL_COLOR} size={22} style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.textInput}
                    value={poolName}
                    onChangeText={setPoolName}
                    maxLength={60}
                    placeholder="Ej. Comida y salidas"
                    placeholderTextColor="#6b7280"
                  />
                </View>

                <Text style={styles.fieldLabel}>Categorías que comparten el monto</Text>
                {poolOptions.length === 0 ? (
                  <Text style={styles.emptyCategories}>Todas tus categorías ya tienen presupuesto.</Text>
                ) : poolOptions.map(cat => {
                  const selected = poolCategoryIds.includes(cat.id)
                  const otherGroup = poolSuperId !== undefined && !selected && (cat.superCategoryId ?? null) !== poolSuperId
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[styles.categoryRow, selected && styles.categoryRowSelected, otherGroup && styles.categoryRowDisabled]}
                      onPress={() => togglePoolCategory(cat.id)}
                      disabled={otherGroup}
                      activeOpacity={0.7}
                    >
                      <CategoryIcon icon={cat.icon} color={cat.color} size={26} style={{ marginRight: 10 }} />
                      <Text style={styles.categoryName} numberOfLines={1}>{cat.name}</Text>
                      <Ionicons
                        name={selected ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={selected ? '#4ade80' : '#6b7280'}
                      />
                    </TouchableOpacity>
                  )
                })}
                {poolSuperId !== undefined && (
                  <Text style={styles.hint}>Un fondo junta categorías del mismo grupo.</Text>
                )}
              </>
            ) : isEdit ? (
              <View style={styles.fixedCategoryRow}>
                <CategoryIcon icon={budgetIcon(budget!)} color={budgetColor(budget!)} size={28} style={{ marginRight: 10 }} />
                <Text style={styles.fixedCategoryName}>{budgetName(budget!)}</Text>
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
                ) : availableCategories.map(cat => {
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
              </>
            )}

            <Text style={styles.fieldLabel}>Monto mensual</Text>
            <View style={styles.inputRow}>
              <Text style={styles.currencyPrefix}>{currencySymbol}</Text>
              <TextInput
                style={styles.textInput}
                value={amountInput}
                onChangeText={setAmountInput}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor="#6b7280"
              />
            </View>
            {average != null && average > 0 && (
              <TouchableOpacity style={styles.suggestion} onPress={() => setAmountInput(amountText(average))} activeOpacity={0.7}>
                <Ionicons name="analytics-outline" size={14} color="#a78bfa" />
                <Text style={styles.suggestionText}>
                  Gastas en promedio {currencySymbol}{fmt(average)} al mes
                  {averages && averages.months > 1 ? ` (últimos ${averages.months} meses)` : ' (el mes pasado)'}
                </Text>
                <Text style={styles.suggestionAction}>Usar</Text>
              </TouchableOpacity>
            )}

            <Text style={styles.fieldLabel}>Tipo</Text>
            <View style={styles.segment}>
              {(['Variable', 'Fixed'] as const).map(k => (
                <TouchableOpacity
                  key={k}
                  style={[styles.segmentBtn, kind === k && styles.segmentBtnActive]}
                  onPress={() => setKind(k)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.segmentText, kind === k && styles.segmentTextActive]}>
                    {k === 'Variable' ? 'Variable' : 'Fijo'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.hint}>
              {kind === 'Variable'
                ? 'Te puedes pasar (comida afuera, salidas): te avisamos al 80% y cuando llegues al límite.'
                : 'Se paga sí o sí (alquiler, cuotas): lo ves con su barra, sin avisos.'}
            </Text>
            {kind === 'Variable' && fixedSuper && (
              <Text style={styles.hint}>
                {budgetName(fixedSuper)} también pasa a variable: una super categoría es fija solo si todas sus categorías lo son.
              </Text>
            )}

            {kind === 'Variable' && (
              <>
                <Text style={styles.fieldLabel}>Tope por semana (opcional)</Text>
                <View style={styles.inputRow}>
                  <Text style={styles.currencyPrefix}>{currencySymbol}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={weeklyInput}
                    onChangeText={setWeeklyInput}
                    keyboardType="decimal-pad"
                    placeholder="Sin tope semanal"
                    placeholderTextColor="#6b7280"
                  />
                </View>
                {suggestion != null && suggestion > 0 && weeklyInput.trim() === '' && (
                  <TouchableOpacity style={styles.suggestion} onPress={() => setWeeklyInput(String(suggestion))} activeOpacity={0.7}>
                    <Ionicons name="calendar-outline" size={14} color="#a78bfa" />
                    <Text style={styles.suggestionText}>
                      Tu mes repartido en semanas: {currencySymbol}{fmt(suggestion)} de lunes a domingo
                    </Text>
                    <Text style={styles.suggestionAction}>Usar</Text>
                  </TouchableOpacity>
                )}
                <Text style={styles.hint}>Con tope, también te avisamos cuando lo gastes en la semana.</Text>
              </>
            )}
          </ScrollView>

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
  sheet: { backgroundColor: '#1f2937', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40, maxHeight: '92%' },
  title: { color: '#ffffff', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  body: { flexGrow: 0 },
  help: { color: '#9ca3af', fontSize: 13, lineHeight: 18, marginBottom: 8 },
  fieldLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '500', marginBottom: 8, marginTop: 12 },
  hint: { color: '#6b7280', fontSize: 12, lineHeight: 16, marginTop: 6 },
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
  categoryRowDisabled: { opacity: 0.35 },
  categoryName: { color: '#e5e7eb', fontSize: 14, fontWeight: '500', flex: 1 },
  emptyCategories: { color: '#6b7280', fontSize: 13, marginBottom: 8 },
  fixedCategoryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  fixedCategoryName: { color: '#e5e7eb', fontSize: 15, fontWeight: '600' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  currencyPrefix: { color: '#9ca3af', fontSize: 16, marginRight: 6 },
  textInput: { flex: 1, color: '#e5e7eb', fontSize: 16, paddingVertical: 12 },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#a78bfa1a',
    borderWidth: 1,
    borderColor: '#a78bfa66',
  },
  suggestionText: { flex: 1, color: '#c4b5fd', fontSize: 12 },
  suggestionAction: { color: '#a78bfa', fontSize: 12, fontWeight: '700' },
  segment: { flexDirection: 'row', gap: 8 },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#374151',
  },
  segmentBtnActive: { backgroundColor: '#a78bfa1a', borderColor: '#a78bfa66' },
  segmentText: { color: '#9ca3af', fontSize: 14, fontWeight: '600' },
  segmentTextActive: { color: '#c4b5fd' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#374151', alignItems: 'center' },
  cancelText: { color: '#d1d5db', fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#16a34a', alignItems: 'center' },
  saveBtnDisabled: { backgroundColor: '#374151' },
  saveText: { color: '#ffffff', fontWeight: '600' },
})
