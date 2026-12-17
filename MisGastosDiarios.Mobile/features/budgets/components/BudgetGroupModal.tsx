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
import { formatMoney as fmt } from '@/features/goals/utils'
import { Budget, BudgetKind, budgetsApi } from '../api/budgetsApi'
import { averageOf, superAverageOf, useBudgetAverages } from '../hooks/useBudgetAverages'
import { budgetColor, budgetIcon, budgetName, suggestedWeekly } from '../utils/budgetDisplay'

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

function amountText(n: number): string {
  return String(Math.round(n * 100) / 100)
}

/** "Taxis", "Taxis y Salidas", "Taxis, Salidas y Café". */
function joinNames(names: string[]): string {
  return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`
}

export function BudgetGroupModal({ visible, onClose, onSaved, currencySymbol, superCategory, categories, budgets }: Props) {
  const [superAmountText, setSuperAmountText] = useState('')
  const [childAmounts, setChildAmounts] = useState<Record<number, string>>({})
  /** Solo las que el usuario tocó; las demás quedan como están (o, si son nuevas, como la super). */
  const [childKinds, setChildKinds] = useState<Record<number, BudgetKind>>({})
  /** Tope por semana de cada categoría (solo las variables lo usan); vacío, sin tope. */
  const [childWeekly, setChildWeekly] = useState<Record<number, string>>({})
  const [superKind, setSuperKind] = useState<BudgetKind>('Variable')
  const [superWeeklyText, setSuperWeeklyText] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const averages = useBudgetAverages(visible)

  // Las categorías de un fondo compartido no llevan monto propio: el fondo se muestra aparte.
  const pooledCategoryIds = useMemo(
    () => new Set(budgets.filter(b => b.isPool).flatMap(b => b.categoryIds)),
    [budgets],
  )

  const children = useMemo(
    () => (superCategory
      ? categories.filter(c => c.superCategoryId === superCategory.id && !pooledCategoryIds.has(c.id))
      : []),
    [categories, superCategory, pooledCategoryIds],
  )

  const pools = useMemo(() => {
    if (!superCategory) return []
    return budgets.filter(b => b.isPool && b.categoryIds.length > 0 && b.categoryIds.every(id =>
      categories.find(c => c.id === id)?.superCategoryId === superCategory.id))
  }, [budgets, categories, superCategory])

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
    setSuperAmountText(existingSuperBudget ? amountText(existingSuperBudget.amount) : '')
    setSuperKind(existingSuperBudget?.kind ?? 'Variable')
    setSuperWeeklyText(existingSuperBudget?.weeklyAmount != null ? amountText(existingSuperBudget.weeklyAmount) : '')
    const initial: Record<number, string> = {}
    const initialWeekly: Record<number, string> = {}
    for (const c of children) {
      const b = existingChildBudgets.get(c.id)
      if (b) initial[c.id] = amountText(b.amount)
      if (b?.weeklyAmount != null) initialWeekly[c.id] = amountText(b.weeklyAmount)
    }
    setChildAmounts(initial)
    setChildKinds({})
    setChildWeekly(initialWeekly)
  }, [visible, superCategory, existingSuperBudget, existingChildBudgets, children])

  const kindOf = (c: ExpenseCategory): BudgetKind => childKinds[c.id] ?? existingChildBudgets.get(c.id)?.kind ?? superKind

  // La super es fija solo si todo lo de adentro con monto (categorías y fondos) es fijo: si algo es variable, ella también.
  const variableInside = [
    ...children.filter(c => parseAmount(childAmounts[c.id] ?? '') > 0 && kindOf(c) === 'Variable').map(c => c.name),
    ...pools.filter(p => p.kind === 'Variable').map(p => budgetName(p)),
  ]
  const effectiveSuperKind: BudgetKind = variableInside.length > 0 ? 'Variable' : superKind

  const superAmount = parseAmount(superAmountText)
  const childSum = children.reduce((sum, c) => sum + parseAmount(childAmounts[c.id] ?? ''), 0)
    + pools.reduce((sum, p) => sum + p.amount, 0)
  const overWarning = superAmount > 0 && childSum > superAmount
  const superWeekly = effectiveSuperKind === 'Variable' && superWeeklyText.trim() ? parseAmount(superWeeklyText) : null
  const superAverage = superCategory ? superAverageOf(averages, superCategory.id) : null

  async function handleSave() {
    if (!superCategory || isSaving) return
    setIsSaving(true)
    try {
      // Primero las hijas: el backend decide si la super puede ser fija mirando cómo quedaron.
      const childOps: Promise<unknown>[] = []
      for (const c of children) {
        const desired = parseAmount(childAmounts[c.id] ?? '')
        const existing = existingChildBudgets.get(c.id)
        const kind = kindOf(c)
        const weekly = parseAmount(childWeekly[c.id] ?? '')
        const weeklyAmount = kind === 'Variable' && weekly > 0 ? weekly : null
        if (desired > 0 && !existing)
          childOps.push(budgetsApi.createBudget({ categoryId: c.id, amount: desired, kind, weeklyAmount }))
        else if (desired > 0 && existing && (
          existing.amount !== desired ||
          existing.kind !== kind ||
          (existing.weeklyAmount ?? null) !== weeklyAmount))
          childOps.push(budgetsApi.updateBudget({ id: existing.id, amount: desired, kind, weeklyAmount }))
        else if (desired === 0 && existing)
          childOps.push(budgetsApi.deleteBudget(existing.id))
      }
      await Promise.all(childOps)

      // Total de la super
      const desiredSuper = superAmount > 0 ? superAmount : null
      const superChanged = existingSuperBudget != null && (
        existingSuperBudget.amount !== desiredSuper ||
        existingSuperBudget.kind !== effectiveSuperKind ||
        (existingSuperBudget.weeklyAmount ?? null) !== superWeekly)
      if (desiredSuper != null && !existingSuperBudget)
        await budgetsApi.createBudget({ superCategoryId: superCategory.id, amount: desiredSuper, kind: effectiveSuperKind, weeklyAmount: superWeekly })
      else if (desiredSuper != null && existingSuperBudget && superChanged)
        await budgetsApi.updateBudget({ id: existingSuperBudget.id, amount: desiredSuper, kind: effectiveSuperKind, weeklyAmount: superWeekly })
      else if (desiredSuper == null && existingSuperBudget)
        await budgetsApi.deleteBudget(existingSuperBudget.id)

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
          {superAverage != null && superAverage > 0 && (
            <TouchableOpacity style={styles.suggestion} onPress={() => setSuperAmountText(amountText(superAverage))} activeOpacity={0.7}>
              <Ionicons name="analytics-outline" size={14} color="#a78bfa" />
              <Text style={styles.suggestionText}>Gastas en promedio {currencySymbol}{fmt(superAverage)} al mes</Text>
              <Text style={styles.suggestionAction}>Usar</Text>
            </TouchableOpacity>
          )}

          {superAmount > 0 && (
            <View style={styles.kindRow}>
              {(['Variable', 'Fixed'] as const).map(k => {
                const locked = k === 'Fixed' && variableInside.length > 0
                return (
                  <TouchableOpacity
                    key={k}
                    style={[styles.segmentBtn, effectiveSuperKind === k && styles.segmentBtnActive, locked && styles.segmentBtnDisabled]}
                    onPress={() => setSuperKind(k)}
                    disabled={locked}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.segmentText, effectiveSuperKind === k && styles.segmentTextActive]}>
                      {k === 'Variable' ? 'Variable' : 'Fijo'}
                    </Text>
                  </TouchableOpacity>
                )
              })}
              {effectiveSuperKind === 'Variable' && (
                <View style={styles.weeklyBox}>
                  <Text style={styles.currencyPrefixSmall}>{currencySymbol}</Text>
                  <TextInput
                    style={styles.childAmountInput}
                    value={superWeeklyText}
                    onChangeText={setSuperWeeklyText}
                    keyboardType="decimal-pad"
                    placeholder="Tope por semana"
                    placeholderTextColor="#6b7280"
                  />
                </View>
              )}
            </View>
          )}
          {superAmount > 0 && (
            <Text style={styles.hint}>
              {effectiveSuperKind === 'Variable'
                ? `Variable: te avisamos al 80% y al llegar al límite. Tope por semana opcional (tu mes repartido: ${currencySymbol}${fmt(suggestedWeekly(superAmount))}).`
                : 'Fijo: se paga sí o sí, sin avisos.'}
              {variableInside.length > 0 &&
                ` Es variable porque ${joinNames(variableInside)} ${variableInside.length === 1 ? 'es variable' : 'son variables'}: para que sea fijo, todas sus categorías tienen que ser fijas.`}
            </Text>
          )}

          {overWarning && (
            <View style={styles.warningRow}>
              <Ionicons name="alert-circle-outline" size={16} color="#fbbf24" />
              <Text style={styles.warningText}>
                Tus categorías suman más que el total de {superCategory.name}.
              </Text>
            </View>
          )}

          {(children.length > 0 || pools.length > 0) && (
            <>
              <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Categorías</Text>
              <ScrollView style={styles.childList} keyboardShouldPersistTaps="handled">
                {pools.map(p => (
                  <View key={`pool-${p.id}`} style={styles.childRow}>
                    <CategoryIcon icon={budgetIcon(p)} color={budgetColor(p)} size={22} style={{ marginRight: 8 }} />
                    <View style={styles.childNameCol}>
                      <Text style={styles.childName} numberOfLines={1}>{budgetName(p)}</Text>
                      <Text style={styles.childAverage}>
                        Fondo compartido {p.kind === 'Fixed' ? 'fijo' : 'variable'} · se edita desde su fila
                      </Text>
                    </View>
                    <Text style={styles.poolAmount}>{currencySymbol}{fmt(p.amount)}</Text>
                  </View>
                ))}
                {children.map(c => {
                  const avg = averageOf(averages, [c.id])
                  const hasAmount = parseAmount(childAmounts[c.id] ?? '') > 0
                  const childKind = kindOf(c)
                  return (
                  <View key={c.id} style={styles.childBlock}>
                  <View style={styles.childRow}>
                    <CategoryIcon icon={c.icon} color={c.color} size={22} style={{ marginRight: 8 }} />
                    <View style={styles.childNameCol}>
                      <Text style={styles.childName} numberOfLines={1}>{c.name}</Text>
                      {avg != null && avg > 0 && (
                        <TouchableOpacity onPress={() => setChildAmounts(prev => ({ ...prev, [c.id]: amountText(avg) }))} hitSlop={{ top: 6, bottom: 6 }}>
                          <Text style={styles.childAverage}>Promedio {currencySymbol}{fmt(avg)} · <Text style={styles.childAverageAction}>Usar</Text></Text>
                        </TouchableOpacity>
                      )}
                    </View>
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
                  {hasAmount && (
                    <View style={styles.childKindRow}>
                      {(['Variable', 'Fixed'] as const).map(k => (
                        <TouchableOpacity
                          key={k}
                          style={[styles.childKindBtn, childKind === k && styles.segmentBtnActive]}
                          onPress={() => setChildKinds(prev => ({ ...prev, [c.id]: k }))}
                          activeOpacity={0.7}
                        >
                          <Text style={[styles.childKindText, childKind === k && styles.segmentTextActive]}>
                            {k === 'Variable' ? 'Variable' : 'Fijo'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      {childKind === 'Variable' && (
                        <View style={styles.childWeeklyBox}>
                          <Text style={styles.currencyPrefixSmall}>{currencySymbol}</Text>
                          <TextInput
                            style={styles.childWeeklyInput}
                            value={childWeekly[c.id] ?? ''}
                            onChangeText={t => setChildWeekly(prev => ({ ...prev, [c.id]: t }))}
                            keyboardType="decimal-pad"
                            placeholder="Tope por semana"
                            placeholderTextColor="#6b7280"
                          />
                        </View>
                      )}
                    </View>
                  )}
                  </View>
                  )
                })}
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
  sheet: { backgroundColor: '#1f2937', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40, maxHeight: '92%' },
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
  childList: { maxHeight: 340 },
  childRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  childNameCol: { flex: 1, paddingRight: 8 },
  childName: { color: '#e5e7eb', fontSize: 14, fontWeight: '500' },
  childAverage: { color: '#6b7280', fontSize: 11, marginTop: 2 },
  childAverageAction: { color: '#a78bfa', fontWeight: '700' },
  poolAmount: { color: '#c4b5fd', fontSize: 14, fontWeight: '600' },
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
  kindRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  segmentBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#374151',
  },
  segmentBtnActive: { backgroundColor: '#a78bfa1a', borderColor: '#a78bfa66' },
  segmentBtnDisabled: { opacity: 0.35 },
  segmentText: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  segmentTextActive: { color: '#c4b5fd' },
  weeklyBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  childBlock: { paddingVertical: 2 },
  childKindRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 30, marginBottom: 6 },
  childKindBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
  },
  childKindText: { color: '#9ca3af', fontSize: 12, fontWeight: '600' },
  childWeeklyBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  childWeeklyInput: { flex: 1, color: '#e5e7eb', fontSize: 13, paddingVertical: 6, textAlign: 'right' },
  hint: { color: '#6b7280', fontSize: 12, lineHeight: 16, marginTop: 6 },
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
