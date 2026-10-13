import React, { useState, useMemo, useCallback } from 'react'
import { useFocusEffect } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { useExpenses } from '@/features/expenses/hooks/useExpenses'
import { useExpenseCategories } from '@/features/expenses/hooks/useExpenseCategories'
import { useExpenseSuperCategories } from '@/features/expenses/hooks/useExpenseSuperCategories'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { ConfirmDialog } from '@/features/expenses/components/ConfirmDialog'
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'
import { ExpenseSuperCategory } from '@/features/expenses/api/expenseSuperCategoriesApi'
import { getDateRange } from '@/features/expenses/utils/periodRange'
import { useBudgets } from '@/features/budgets/hooks/useBudgets'
import { useDeleteBudget } from '@/features/budgets/hooks/useDeleteBudget'
import { BudgetFormModal } from '@/features/budgets/components/BudgetFormModal'
import { BudgetGroupModal } from '@/features/budgets/components/BudgetGroupModal'
import { BudgetCard, BudgetCardPosition, BudgetCardRow, BudgetSummaryCard, ProgressBar, statusColor } from '@/features/budgets/components/BudgetCards'
import { Budget, budgetsApi } from '@/features/budgets/api/budgetsApi'
import { buildBudgetGroups, Spent, SuperGroup, StandaloneRow } from '@/features/budgets/utils/buildBudgetGroups'

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', MXN: 'MX$', PEN: 'S/', COP: '$', ARS: '$', BRL: 'R$',
  CLP: '$', BOB: 'Bs.', UYU: '$U', PYG: '₲', GTQ: 'Q', HNL: 'L',
  NIO: 'C$', CRC: '₡', DOP: 'RD$', EUR: '€', GBP: '£',
}
function currencySymbol(code: string) { return CURRENCY_SYMBOLS[code] ?? code }
function fmt(n: number) { return n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }

/** Fila con barra: icono + nombre + gastado/total + % + barra. */
function BarRow({ icon, color, name, spent, total, symbol, indented, onPress, expanded, onEdit }: {
  icon: string
  color: string
  name: string
  spent: Spent
  total: number
  symbol: string
  indented?: boolean
  onPress?: () => void
  /** Si está definido, muestra un chevron de desplegable. */
  expanded?: boolean
  /** Si está definido, muestra un botón de editar a la derecha. */
  onEdit?: () => void
}) {
  const pct = total > 0 ? (spent.total / total) * 100 : 0
  const barColor = statusColor(pct)
  return (
    <TouchableOpacity
      style={[styles.budgetRow, indented && styles.indented]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      <View style={styles.budgetTopRow}>
        <View style={styles.budgetLeft}>
          {expanded !== undefined && (
            <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={16} color="#6b7280" style={{ marginRight: 4 }} />
          )}
          <CategoryIcon icon={icon} color={color} size={indented ? 18 : 22} style={{ marginRight: 8 }} />
          <Text style={[styles.budgetName, indented && styles.budgetNameIndented]} numberOfLines={1}>{name}</Text>
        </View>
        <View style={styles.budgetRight}>
          <Text style={styles.budgetAmounts}>
            <Text style={{ color: barColor }}>{spent.hasUnknown ? '~' : ''}{symbol}{fmt(spent.total)}</Text>
            <Text style={styles.budgetLimit}> / {symbol}{fmt(total)}</Text>
          </Text>
          <Text style={[styles.budgetPct, { color: barColor }]}>{pct.toFixed(0)}%</Text>
        </View>
        {onEdit && (
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={onEdit}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="create-outline" size={16} color="#9ca3af" />
          </TouchableOpacity>
        )}
      </View>
      <ProgressBar pct={pct} color={barColor} />
    </TouchableOpacity>
  )
}

/** Fila de desglose: icono + nombre + solo gasto, sin barra. */
function SpendLine({ icon, color, name, spent, symbol }: {
  icon: string
  color: string
  name: string
  spent: Spent
  symbol: string
}) {
  return (
    <View style={[styles.budgetRow, styles.indented]}>
      <View style={styles.budgetTopRow}>
        <View style={styles.budgetLeft}>
          <CategoryIcon icon={icon} color={color} size={18} style={{ marginRight: 8 }} />
          <Text style={[styles.budgetName, styles.budgetNameIndented]} numberOfLines={1}>{name}</Text>
        </View>
        <Text style={styles.spendOnly}>{spent.hasUnknown ? '~' : ''}{symbol}{fmt(spent.total)}</Text>
      </View>
    </View>
  )
}

/** Standalone cuyo menú de acciones (editar/eliminar) está abierto. */
type ActionTarget = StandaloneRow

/** Posición de una card dentro del bloque conectado de `total` cards. */
function cardPosition(index: number, total: number): BudgetCardPosition {
  if (total === 1) return 'only'
  if (index === 0) return 'first'
  if (index === total - 1) return 'last'
  return 'middle'
}

export default function BudgetsScreen() {
  const insets = useSafeAreaInsets()
  const [monthOffset, setMonthOffset] = useState(0)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [presetCategory, setPresetCategory] = useState<ExpenseCategory | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [groupSuper, setGroupSuper] = useState<ExpenseSuperCategory | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null)
  const [deleteGroupTarget, setDeleteGroupTarget] = useState<SuperGroup | null>(null)
  const [actionTarget, setActionTarget] = useState<ActionTarget | null>(null)
  const [expandedSupers, setExpandedSupers] = useState<Set<number>>(new Set())

  const { localCurrency } = useUserSettings()
  const { budgets, isLoading: budgetsLoading, error, refetch: refetchBudgets } = useBudgets()
  const { categories, refetch: refetchCategories } = useExpenseCategories()
  const { superCategories, refetch: refetchSuperCategories } = useExpenseSuperCategories()
  const { deleteBudget } = useDeleteBudget()

  const [startDate, endDate] = useMemo(() => getDateRange('month', monthOffset), [monthOffset])
  const { data: expenses, isLoading: expensesLoading, refetch: refetchExpenses } = useExpenses(startDate, endDate)

  useFocusEffect(
    useCallback(() => {
      refetchBudgets()
      refetchCategories()
      refetchSuperCategories()
      refetchExpenses()
    }, [refetchBudgets, refetchCategories, refetchSuperCategories, refetchExpenses])
  )

  const spentByCategory = useMemo(() => {
    const map = new Map<number, Spent>()
    for (const e of expenses) {
      if (e.categoryId == null) continue
      if (!map.has(e.categoryId)) map.set(e.categoryId, { total: 0, hasUnknown: false })
      const entry = map.get(e.categoryId)!
      if (e.currency === localCurrency) entry.total += e.amount
      else if (e.localCurrencyAmount != null) entry.total += e.localCurrencyAmount
      else entry.hasUnknown = true
    }
    return map
  }, [expenses, localCurrency])

  const { groups, standalones, totals } = useMemo(
    () => buildBudgetGroups(budgets, categories, superCategories, spentByCategory),
    [budgets, categories, superCategories, spentByCategory]
  )

  const hasContent = groups.length > 0 || standalones.length > 0

  // Targets disponibles para "Nuevo".
  const shownSuperIds = useMemo(() => new Set(groups.map(g => g.superCategory.id)), [groups])
  const superCategoryIds = useMemo(() => new Set(superCategories.map(s => s.id)), [superCategories])
  const budgetedCategoryIds = useMemo(
    () => new Set(budgets.filter(b => b.categoryId != null).map(b => b.categoryId!)),
    [budgets]
  )
  const availableSupers = useMemo(
    () => superCategories.filter(s => !shownSuperIds.has(s.id)),
    [superCategories, shownSuperIds]
  )
  const availableStandaloneCategories = useMemo(
    () => categories.filter(c =>
      !(c.superCategoryId != null && superCategoryIds.has(c.superCategoryId)) &&
      !budgetedCategoryIds.has(c.id)
    ),
    [categories, superCategoryIds, budgetedCategoryIds]
  )

  const isLoading = budgetsLoading || expensesLoading
  const symbol = currencySymbol(localCurrency)

  function closeForm() {
    setFormOpen(false)
    setEditingBudget(null)
    setPresetCategory(null)
  }

  const actionTitle = actionTarget?.budget.categoryName ?? ''

  function handleActionEdit() {
    if (!actionTarget) return
    setEditingBudget(actionTarget.budget)
    setPresetCategory(null)
    setFormOpen(true)
    setActionTarget(null)
  }

  function handleActionDelete() {
    if (!actionTarget) return
    setDeleteTarget(actionTarget.budget)
    setActionTarget(null)
  }

  async function confirmDeleteGroup() {
    const group = deleteGroupTarget
    setDeleteGroupTarget(null)
    if (!group) return
    const ids = [group.ownBudgetId, ...group.children.map(c => c.budgetId)]
      .filter((id): id is number => id != null)
    await Promise.all(ids.map(id => budgetsApi.deleteBudget(id)))
    refetchBudgets()
  }

  function toggleSuper(id: number) {
    setExpandedSupers(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function pickSuper(s: ExpenseSuperCategory) {
    setPickerOpen(false)
    setGroupSuper(s)
  }

  function pickCategory(c: ExpenseCategory) {
    setPickerOpen(false)
    setPresetCategory(c)
    setEditingBudget(null)
    setFormOpen(true)
  }

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={[styles.safeArea, { paddingTop: insets.top, paddingBottom: 84 }]}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Presupuestos</Text>
            {hasContent && (
              <TouchableOpacity style={styles.newBtn} onPress={() => setPickerOpen(true)} activeOpacity={0.8}>
                <Ionicons name="add" size={16} color="#ffffff" />
                <Text style={styles.newBtnText}>Nuevo</Text>
              </TouchableOpacity>
            )}
          </View>

          {isLoading && (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color="#4ade80" />
            </View>
          )}

          {!isLoading && error && (
            <View style={styles.centered}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {!isLoading && !error && !hasContent && (
            <View style={styles.centered}>
              <Ionicons name="wallet-outline" size={48} color="#374151" />
              <Text style={styles.emptyText}>Aún no tienes presupuestos</Text>
              <TouchableOpacity style={styles.emptyCreateBtn} onPress={() => setPickerOpen(true)} activeOpacity={0.8}>
                <Text style={styles.emptyCreateText}>Crear presupuesto</Text>
              </TouchableOpacity>
            </View>
          )}

          {!isLoading && !error && hasContent && (
            <>
              <BudgetSummaryCard
                spent={totals.total}
                budgeted={totals.budgeted}
                hasUnknown={totals.hasUnknown}
                localCurrency={localCurrency}
                monthOffset={monthOffset}
                onMonthChange={setMonthOffset}
              />

              <View style={styles.budgetsList}>
                {groups.map((group, gi) => {
                  const isExpanded = expandedSupers.has(group.superCategory.id)
                  return (
                    <BudgetCard
                      key={`super-${group.superCategory.id}`}
                      style={styles.groupBlock}
                      position={cardPosition(gi, groups.length + standalones.length)}
                    >
                      <BudgetCardRow
                        icon={group.superCategory.icon}
                        color={group.superCategory.color}
                        name={group.superCategory.name}
                        spent={group.spent}
                        total={group.effectiveTotal}
                        symbol={symbol}
                        expandable
                        expanded={isExpanded}
                        onAction={() => toggleSuper(group.superCategory.id)}
                      />
                      {group.overWarning && (
                        <View style={styles.warningRow}>
                          <Ionicons name="alert-circle-outline" size={14} color="#fbbf24" />
                          <Text style={styles.warningText}>
                            Tus categorías suman más que el total de {group.superCategory.name}.
                          </Text>
                        </View>
                      )}
                      {isExpanded && group.children.map(child => {
                        if (child.budgetAmount != null) {
                          return (
                            <BarRow
                              key={`child-${child.category.id}`}
                              icon={child.category.icon}
                              color={child.category.color}
                              name={child.category.name}
                              spent={child.spent}
                              total={child.budgetAmount}
                              symbol={symbol}
                              indented
                              onPress={() => setGroupSuper(group.superCategory)}
                            />
                          )
                        }
                        if (child.spent.total > 0) {
                          return (
                            <SpendLine
                              key={`child-${child.category.id}`}
                              icon={child.category.icon}
                              color={child.category.color}
                              name={child.category.name}
                              spent={child.spent}
                              symbol={symbol}
                            />
                          )
                        }
                        return null
                      })}
                      {isExpanded && (
                        <View style={styles.groupActions}>
                          <TouchableOpacity
                            style={styles.groupActionBtn}
                            onPress={() => setGroupSuper(group.superCategory)}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="pencil-outline" size={14} color="#9ca3af" />
                            <Text style={styles.groupActionText}>Editar</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.groupActionBtn}
                            onPress={() => setDeleteGroupTarget(group)}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="trash-outline" size={14} color="#fca5a5" />
                            <Text style={[styles.groupActionText, { color: '#fca5a5' }]}>Eliminar</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </BudgetCard>
                  )
                })}

                {standalones.map(({ budget, spent }, si) => (
                  <BudgetCard
                    key={`cat-${budget.id}`}
                    style={styles.standaloneRow}
                    position={cardPosition(groups.length + si, groups.length + standalones.length)}
                  >
                    <BudgetCardRow
                      icon={budget.categoryIcon ?? 'pricetag'}
                      color={budget.categoryColor ?? '#6366f1'}
                      name={budget.categoryName ?? ''}
                      spent={spent}
                      total={budget.amount}
                      symbol={symbol}
                      onAction={() => setActionTarget({ budget, spent })}
                    />
                  </BudgetCard>
                ))}
              </View>
            </>
          )}
        </ScrollView>

        <TargetPickerModal
          visible={pickerOpen}
          onClose={() => setPickerOpen(false)}
          supers={availableSupers}
          categories={availableStandaloneCategories}
          onPickSuper={pickSuper}
          onPickCategory={pickCategory}
        />

        <BudgetGroupModal
          visible={!!groupSuper}
          onClose={() => setGroupSuper(null)}
          onSaved={refetchBudgets}
          currencySymbol={symbol}
          superCategory={groupSuper}
          categories={categories}
          budgets={budgets}
        />

        <BudgetFormModal
          visible={formOpen}
          onClose={closeForm}
          onSuccess={() => { closeForm(); refetchBudgets() }}
          currencySymbol={symbol}
          categories={categories}
          existingCategoryIds={budgets.filter(b => b.categoryId != null).map(b => b.categoryId!)}
          budget={editingBudget}
          presetCategory={presetCategory}
        />

        <ConfirmDialog
          visible={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          icon="trash-outline"
          variant="danger"
          title="Eliminar presupuesto"
          message={deleteTarget ? `¿Eliminar el presupuesto de ${deleteTarget.categoryName}?` : undefined}
          confirmLabel="Eliminar"
          onConfirm={() => {
            if (deleteTarget) deleteBudget(deleteTarget.id, refetchBudgets)
            setDeleteTarget(null)
          }}
        />

        <ConfirmDialog
          visible={!!deleteGroupTarget}
          onClose={() => setDeleteGroupTarget(null)}
          icon="trash-outline"
          variant="danger"
          title="Eliminar presupuesto"
          message={deleteGroupTarget ? `¿Eliminar el presupuesto de ${deleteGroupTarget.superCategory.name} y el de sus categorías?` : undefined}
          confirmLabel="Eliminar"
          onConfirm={confirmDeleteGroup}
        />

        <Modal
          visible={!!actionTarget}
          animationType="slide"
          transparent
          onRequestClose={() => setActionTarget(null)}
        >
          <Pressable style={styles.overlay} onPress={() => setActionTarget(null)}>
            <Pressable style={styles.sheet} onPress={e => e.stopPropagation()}>
              <Text style={styles.sheetTitle}>{actionTitle}</Text>
              <TouchableOpacity style={styles.actionBtn} onPress={handleActionEdit}>
                <Ionicons name="pencil-outline" size={18} color="#e5e7eb" />
                <Text style={styles.actionBtnText}>Editar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDanger]} onPress={handleActionDelete}>
                <Ionicons name="trash-outline" size={18} color="#fca5a5" />
                <Text style={[styles.actionBtnText, { color: '#fca5a5' }]}>Eliminar</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    </LinearGradient>
  )
}

function TargetPickerModal({ visible, onClose, supers, categories, onPickSuper, onPickCategory }: {
  visible: boolean
  onClose: () => void
  supers: ExpenseSuperCategory[]
  categories: ExpenseCategory[]
  onPickSuper: (s: ExpenseSuperCategory) => void
  onPickCategory: (c: ExpenseCategory) => void
}) {
  const empty = supers.length === 0 && categories.length === 0
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Nuevo presupuesto</Text>
          {empty && (
            <Text style={styles.pickerEmpty}>Ya asignaste presupuesto a todo.</Text>
          )}
          <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
            {supers.length > 0 && (
              <>
                <Text style={styles.pickerSection}>Super categorías</Text>
                {supers.map(s => (
                  <TouchableOpacity key={`s-${s.id}`} style={styles.pickerRow} onPress={() => onPickSuper(s)} activeOpacity={0.7}>
                    <CategoryIcon icon={s.icon} color={s.color} size={24} style={{ marginRight: 10 }} />
                    <Text style={styles.pickerName} numberOfLines={1}>{s.name}</Text>
                  </TouchableOpacity>
                ))}
              </>
            )}
            {categories.length > 0 && (
              <>
                <Text style={styles.pickerSection}>Categorías</Text>
                {categories.map(c => (
                  <TouchableOpacity key={`c-${c.id}`} style={styles.pickerRow} onPress={() => onPickCategory(c)} activeOpacity={0.7}>
                    <CategoryIcon icon={c.icon} color={c.color} size={24} style={{ marginRight: 10 }} />
                    <Text style={styles.pickerName} numberOfLines={1}>{c.name}</Text>
                  </TouchableOpacity>
                ))}
              </>
            )}
          </ScrollView>
          <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headerTitle: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0A84FF',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  newBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 13 },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 64, gap: 12 },
  errorText: { color: '#f87171', fontSize: 14, textAlign: 'center' },
  emptyText: { color: '#6b7280', fontSize: 14 },
  emptyCreateBtn: { backgroundColor: '#0A84FF', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 10 },
  emptyCreateText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  budgetsList: { gap: 0 },
  groupBlock: {},
  standaloneRow: {},
  groupActions: { flexDirection: 'row', gap: 8, marginTop: 8, marginLeft: 24 },
  groupActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
  },
  groupActionText: { color: '#9ca3af', fontSize: 11, fontWeight: '600' },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    marginBottom: 8,
  },
  actionBtnText: { color: '#e5e7eb', fontSize: 15, fontWeight: '500' },
  actionBtnDanger: { borderColor: '#7f1d1d', backgroundColor: '#7f1d1d22' },
  indented: { marginLeft: 24 },
  budgetRow: { paddingVertical: 4 },
  budgetTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  budgetLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, paddingRight: 8 },
  budgetName: { color: '#e5e7eb', fontSize: 12, fontWeight: '500', flex: 1 },
  budgetNameIndented: { color: '#cbd5e1', fontSize: 11, fontWeight: '400' },
  budgetRight: { alignItems: 'flex-end', flexShrink: 0 },
  budgetAmounts: { fontSize: 11, fontWeight: '600' },
  budgetLimit: { color: '#6b7280', fontSize: 10, fontWeight: '400' },
  budgetPct: { fontSize: 11, marginTop: 2 },
  spendOnly: { color: '#9ca3af', fontSize: 13, fontWeight: '500', flexShrink: 0 },
  deleteBtn: { marginLeft: 12 },
  warningRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 24, marginBottom: 4 },
  warningText: { color: '#fbbf24', fontSize: 12, flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#1f2937', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40 },
  sheetTitle: { color: '#ffffff', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  pickerEmpty: { color: '#6b7280', fontSize: 13, marginBottom: 8 },
  pickerList: { maxHeight: 360 },
  pickerSection: { color: '#6b7280', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 12, marginBottom: 6 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  pickerName: { color: '#e5e7eb', fontSize: 15, fontWeight: '500', flex: 1 },
  cancelBtn: { paddingVertical: 12, borderRadius: 10, backgroundColor: '#374151', alignItems: 'center', marginTop: 16 },
  cancelText: { color: '#d1d5db', fontWeight: '600' },
})
