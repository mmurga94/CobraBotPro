import React, { useState, useMemo, useCallback } from 'react'
import { useFocusEffect } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import {
  ActivityIndicator,
  Alert,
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
import { useBudgetStatus } from '@/features/budgets/hooks/useBudgetStatus'
import { useBudgetTransfers } from '@/features/budgets/hooks/useBudgetTransfers'
import { useDeleteBudget } from '@/features/budgets/hooks/useDeleteBudget'
import { BudgetFormModal } from '@/features/budgets/components/BudgetFormModal'
import { BudgetGroupModal } from '@/features/budgets/components/BudgetGroupModal'
import { TransferModal } from '@/features/budgets/components/TransferModal'
import { BudgetCard, BudgetCardPosition, BudgetCardRow, BudgetSummaryCard, ProgressBar, statusColor } from '@/features/budgets/components/BudgetCards'
import { Budget, BudgetStatusItem, BudgetTransfer, budgetsApi } from '@/features/budgets/api/budgetsApi'
import { buildBudgetGroups, Spent, SuperGroup } from '@/features/budgets/utils/buildBudgetGroups'
import { budgetColor, budgetIcon, budgetName } from '@/features/budgets/utils/budgetDisplay'

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', MXN: 'MX$', PEN: 'S/', COP: '$', ARS: '$', BRL: 'R$',
  CLP: '$', BOB: 'Bs.', UYU: '$U', PYG: '₲', GTQ: 'Q', HNL: 'L',
  NIO: 'C$', CRC: '₡', DOP: 'RD$', EUR: '€', GBP: '£',
}
function currencySymbol(code: string) { return CURRENCY_SYMBOLS[code] ?? code }
function fmt(n: number) { return n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** Líneas debajo de la barra: cómo va la semana (con tope semanal), lo movido y las categorías del fondo. */
function BudgetFooter({ budget, week, poolCategories, symbol }: {
  budget: Budget
  /** Solo en el mes en curso. */
  week?: BudgetStatusItem
  poolCategories?: ExpenseCategory[]
  symbol: string
}) {
  const lines: React.ReactNode[] = []
  if (poolCategories && poolCategories.length > 0) {
    lines.push(
      <Text key="pool" style={styles.footerText} numberOfLines={1}>
        {poolCategories.map(c => c.name).join(' · ')}
      </Text>
    )
  } else if (budget.isPool) {
    lines.push(<Text key="pool" style={styles.footerText}>Sin categorías: edítalo para elegirlas.</Text>)
  }
  if (week && week.weeklyAmount != null && week.weekSpent != null) {
    const pct = week.weeklyAmount > 0 ? (week.weekSpent / week.weeklyAmount) * 100 : 0
    const remaining = week.weeklyAmount - week.weekSpent
    lines.push(
      <Text key="week" style={[styles.footerText, { color: statusColor(pct) }]} numberOfLines={1}>
        Semana: {symbol}{fmt(week.weekSpent)} de {symbol}{fmt(week.weeklyAmount)}
        {remaining >= 0 ? ` · te quedan ${symbol}${fmt(remaining)}` : ` · te pasaste por ${symbol}${fmt(-remaining)}`}
      </Text>
    )
  }
  if (budget.transferred !== 0) {
    lines.push(
      <Text key="moved" style={[styles.footerText, styles.footerMoved]} numberOfLines={1}>
        {budget.transferred > 0
          ? `Incluye ${symbol}${fmt(budget.transferred)} movidos de otras partidas`
          : `Moviste ${symbol}${fmt(-budget.transferred)} a otras partidas`}
      </Text>
    )
  }
  return lines.length > 0 ? <>{lines}</> : null
}

/** Fila con barra: icono + nombre + gastado/total + % + barra. */
function BarRow({ icon, color, name, spent, total, symbol, indented, onPress, expanded, onEdit, badge, footer }: {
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
  badge?: string
  footer?: React.ReactNode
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
          {badge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          )}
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
      {footer && <View style={styles.barRowFooter}>{footer}</View>}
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

/** Presupuesto (de categoría o fondo compartido) cuyo menú de acciones está abierto. */
type ActionTarget = { budget: Budget; spent: Spent }

/** Mover presupuesto: desde una partida (`fromId`) o para cubrir otra (`toId`). */
type TransferTarget = { fromId?: number; toId?: number; presetAmount?: number }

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
  const [poolFormOpen, setPoolFormOpen] = useState(false)
  const [groupSuper, setGroupSuper] = useState<ExpenseSuperCategory | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null)
  const [deleteGroupTarget, setDeleteGroupTarget] = useState<SuperGroup | null>(null)
  const [actionTarget, setActionTarget] = useState<ActionTarget | null>(null)
  const [transferTarget, setTransferTarget] = useState<TransferTarget | null>(null)
  const [undoTarget, setUndoTarget] = useState<BudgetTransfer | null>(null)
  const [expandedSupers, setExpandedSupers] = useState<Set<number>>(new Set())

  const [startDate, endDate] = useMemo(() => getDateRange('month', monthOffset), [monthOffset])
  const monthLabel = MONTHS[Number(startDate.slice(5, 7)) - 1] ?? ''
  const isCurrentMonth = monthOffset === 0

  const { localCurrency } = useUserSettings()
  const { budgets, isLoading: budgetsLoading, error, refetch: refetchBudgets } = useBudgets(startDate)
  const { status, refetch: refetchStatus } = useBudgetStatus()
  const { transfers, refetch: refetchTransfers } = useBudgetTransfers(startDate)
  const { categories, refetch: refetchCategories } = useExpenseCategories()
  const { superCategories, refetch: refetchSuperCategories } = useExpenseSuperCategories()
  const { deleteBudget } = useDeleteBudget()

  const { data: expenses, isLoading: expensesLoading, refetch: refetchExpenses } = useExpenses(startDate, endDate)

  /** Después de guardar, mover o eliminar: los montos del mes, lo movido y la semana. */
  const refreshBudgets = useCallback(() => {
    refetchBudgets()
    refetchTransfers()
    refetchStatus()
  }, [refetchBudgets, refetchTransfers, refetchStatus])

  useFocusEffect(
    useCallback(() => {
      refreshBudgets()
      refetchCategories()
      refetchSuperCategories()
      refetchExpenses()
    }, [refreshBudgets, refetchCategories, refetchSuperCategories, refetchExpenses])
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

  // Lo gastado de cada presupuesto en el mes, para "Mover presupuesto".
  const spentByBudgetId = useMemo(() => {
    const map = new Map<number, number>()
    const sum = (ids: number[]) => ids.reduce((s, id) => s + (spentByCategory.get(id)?.total ?? 0), 0)
    for (const b of budgets) {
      if (b.isPool) map.set(b.id, sum(b.categoryIds))
      else if (b.categoryId != null) map.set(b.id, sum([b.categoryId]))
      else if (b.superCategoryId != null)
        map.set(b.id, sum(categories.filter(c => c.superCategoryId === b.superCategoryId).map(c => c.id)))
    }
    return map
  }, [budgets, categories, spentByCategory])

  // La semana solo se muestra en el mes en curso.
  const weekById = useMemo(() => {
    const map = new Map<number, BudgetStatusItem>()
    if (isCurrentMonth) for (const s of status?.budgets ?? []) map.set(s.id, s)
    return map
  }, [status, isCurrentMonth])

  const hasContent = groups.length > 0 || standalones.length > 0

  // Targets disponibles para "Nuevo".
  const shownSuperIds = useMemo(() => new Set(groups.map(g => g.superCategory.id)), [groups])
  const superCategoryIds = useMemo(() => new Set(superCategories.map(s => s.id)), [superCategories])
  // Categorías que ya tienen su propio presupuesto o están en un fondo compartido.
  const takenCategoryIds = useMemo(
    () => [
      ...budgets.filter(b => b.categoryId != null).map(b => b.categoryId!),
      ...budgets.filter(b => b.isPool).flatMap(b => b.categoryIds),
    ],
    [budgets]
  )
  const availableSupers = useMemo(
    () => superCategories.filter(s => !shownSuperIds.has(s.id)),
    [superCategories, shownSuperIds]
  )
  const availableStandaloneCategories = useMemo(
    () => categories.filter(c =>
      !(c.superCategoryId != null && superCategoryIds.has(c.superCategoryId)) &&
      !takenCategoryIds.includes(c.id)
    ),
    [categories, superCategoryIds, takenCategoryIds]
  )
  const canCreatePool = categories.some(c => !takenCategoryIds.includes(c.id))

  const isLoading = budgetsLoading || expensesLoading
  const symbol = currencySymbol(localCurrency)

  function closeForm() {
    setFormOpen(false)
    setPoolFormOpen(false)
    setEditingBudget(null)
    setPresetCategory(null)
  }

  function openActions(budget: Budget, spent: Spent) {
    setActionTarget({ budget, spent })
  }

  const actionExcess = actionTarget ? actionTarget.spent.total - actionTarget.budget.monthAmount : 0

  function handleActionEdit() {
    if (!actionTarget) return
    setEditingBudget(actionTarget.budget)
    setPresetCategory(null)
    setFormOpen(true)
    setActionTarget(null)
  }

  function handleActionMove() {
    if (!actionTarget) return
    setTransferTarget({ fromId: actionTarget.budget.id })
    setActionTarget(null)
  }

  function handleActionCover() {
    if (!actionTarget) return
    setTransferTarget({ toId: actionTarget.budget.id, presetAmount: actionExcess })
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
    const ids = [group.ownBudgetId, ...group.children.map(c => c.budgetId), ...group.pools.map(p => p.budget.id)]
      .filter((id): id is number => id != null)
    await Promise.all(ids.map(id => budgetsApi.deleteBudget(id)))
    refreshBudgets()
  }

  async function confirmUndoTransfer() {
    const transfer = undoTarget
    setUndoTarget(null)
    if (!transfer) return
    try {
      await budgetsApi.deleteTransfer(transfer.id)
    } catch (e) {
      Alert.alert('No se pudo deshacer', e instanceof Error ? e.message : 'Error al deshacer el movimiento')
    }
    refreshBudgets()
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

  function pickPool() {
    setPickerOpen(false)
    setEditingBudget(null)
    setPresetCategory(null)
    setPoolFormOpen(true)
  }

  const cardCount = groups.length + standalones.length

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
                  const own = group.ownBudget
                  const ownExcess = own ? group.spent.total - own.monthAmount : 0
                  return (
                    <BudgetCard
                      key={`super-${group.superCategory.id}`}
                      style={styles.groupBlock}
                      position={cardPosition(gi, cardCount)}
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
                        badge={group.kind === 'Fixed' ? 'Fijo' : undefined}
                        footer={own ? <BudgetFooter budget={own} week={weekById.get(own.id)} symbol={symbol} /> : undefined}
                      />
                      {group.overWarning && (
                        <View style={styles.warningRow}>
                          <Ionicons name="alert-circle-outline" size={14} color="#fbbf24" />
                          <Text style={styles.warningText}>
                            Tus categorías suman más que el total de {group.superCategory.name}.
                          </Text>
                        </View>
                      )}
                      {isExpanded && group.pools.map(pool => (
                        <BarRow
                          key={`pool-${pool.budget.id}`}
                          icon={budgetIcon(pool.budget)}
                          color={budgetColor(pool.budget)}
                          name={budgetName(pool.budget)}
                          spent={pool.spent}
                          total={pool.budget.monthAmount}
                          symbol={symbol}
                          indented
                          badge={pool.budget.kind === 'Fixed' ? 'Fijo' : undefined}
                          footer={<BudgetFooter budget={pool.budget} week={weekById.get(pool.budget.id)} poolCategories={pool.categories} symbol={symbol} />}
                          onPress={() => openActions(pool.budget, pool.spent)}
                        />
                      ))}
                      {isExpanded && group.children.map(child => {
                        if (child.budget != null && child.budgetAmount != null) {
                          const childBudget = child.budget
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
                              badge={childBudget.kind === 'Fixed' ? 'Fijo' : undefined}
                              footer={<BudgetFooter budget={childBudget} week={weekById.get(childBudget.id)} symbol={symbol} />}
                              onPress={() => openActions(childBudget, child.spent)}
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
                          {own && (
                            <TouchableOpacity
                              style={styles.groupActionBtn}
                              onPress={() => setTransferTarget(ownExcess > 0
                                ? { toId: own.id, presetAmount: ownExcess }
                                : { fromId: own.id })}
                              activeOpacity={0.7}
                            >
                              <Ionicons name="swap-horizontal-outline" size={14} color="#9ca3af" />
                              <Text style={styles.groupActionText}>{ownExcess > 0 ? 'Cubrir' : 'Mover'}</Text>
                            </TouchableOpacity>
                          )}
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

                {standalones.map(({ budget, spent, categories: poolCategories }, si) => (
                  <BudgetCard
                    key={`budget-${budget.id}`}
                    style={styles.standaloneRow}
                    position={cardPosition(groups.length + si, cardCount)}
                  >
                    <BudgetCardRow
                      icon={budgetIcon(budget)}
                      color={budgetColor(budget)}
                      name={budgetName(budget)}
                      spent={spent}
                      total={budget.monthAmount}
                      symbol={symbol}
                      onAction={() => openActions(budget, spent)}
                      badge={budget.kind === 'Fixed' ? 'Fijo' : undefined}
                      footer={<BudgetFooter budget={budget} week={weekById.get(budget.id)} poolCategories={poolCategories} symbol={symbol} />}
                    />
                  </BudgetCard>
                ))}
              </View>

              {transfers.length > 0 && (
                <View style={styles.transfers}>
                  <Text style={styles.transfersTitle}>Movido en {monthLabel}</Text>
                  {transfers.map(t => (
                    <View key={t.id} style={styles.transferRow}>
                      <Ionicons name="swap-horizontal-outline" size={16} color="#a78bfa" />
                      <Text style={styles.transferText} numberOfLines={2}>
                        <Text style={styles.transferAmount}>{symbol}{fmt(t.amount)}</Text> de {t.fromName} a {t.toName}
                      </Text>
                      <TouchableOpacity onPress={() => setUndoTarget(t)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Text style={styles.transferUndo}>Deshacer</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </>
          )}
        </ScrollView>

        <TargetPickerModal
          visible={pickerOpen}
          onClose={() => setPickerOpen(false)}
          supers={availableSupers}
          categories={availableStandaloneCategories}
          canCreatePool={canCreatePool}
          onPickSuper={pickSuper}
          onPickCategory={pickCategory}
          onPickPool={pickPool}
        />

        <BudgetGroupModal
          visible={!!groupSuper}
          onClose={() => setGroupSuper(null)}
          onSaved={refreshBudgets}
          currencySymbol={symbol}
          superCategory={groupSuper}
          categories={categories}
          budgets={budgets}
        />

        <BudgetFormModal
          visible={formOpen || poolFormOpen}
          onClose={closeForm}
          onSuccess={() => { closeForm(); refreshBudgets() }}
          currencySymbol={symbol}
          categories={categories}
          existingCategoryIds={takenCategoryIds}
          budget={editingBudget}
          presetCategory={presetCategory}
          pool={poolFormOpen}
          budgets={budgets}
        />

        <TransferModal
          visible={!!transferTarget}
          onClose={() => setTransferTarget(null)}
          onSaved={refreshBudgets}
          currencySymbol={symbol}
          month={startDate}
          monthLabel={monthLabel}
          budgets={budgets}
          spentByBudgetId={spentByBudgetId}
          fromId={transferTarget?.fromId}
          toId={transferTarget?.toId}
          presetAmount={transferTarget?.presetAmount}
        />

        <ConfirmDialog
          visible={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          icon="trash-outline"
          variant="danger"
          title="Eliminar presupuesto"
          message={deleteTarget ? `¿Eliminar el presupuesto de ${budgetName(deleteTarget)}?` : undefined}
          confirmLabel="Eliminar"
          onConfirm={() => {
            if (deleteTarget) deleteBudget(deleteTarget.id, refreshBudgets)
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

        <ConfirmDialog
          visible={!!undoTarget}
          onClose={() => setUndoTarget(null)}
          icon="arrow-undo-outline"
          title="Deshacer movimiento"
          message={undoTarget ? `${symbol}${fmt(undoTarget.amount)} vuelven de ${undoTarget.toName} a ${undoTarget.fromName}.` : undefined}
          confirmLabel="Deshacer"
          onConfirm={confirmUndoTransfer}
        />

        <Modal
          visible={!!actionTarget}
          animationType="slide"
          transparent
          onRequestClose={() => setActionTarget(null)}
        >
          <Pressable style={styles.overlay} onPress={() => setActionTarget(null)}>
            <Pressable style={styles.sheet} onPress={e => e.stopPropagation()}>
              <Text style={styles.sheetTitle}>{actionTarget ? budgetName(actionTarget.budget) : ''}</Text>
              <TouchableOpacity style={styles.actionBtn} onPress={handleActionEdit}>
                <Ionicons name="pencil-outline" size={18} color="#e5e7eb" />
                <Text style={styles.actionBtnText}>Editar</Text>
              </TouchableOpacity>
              {actionExcess > 0 && (
                <TouchableOpacity style={styles.actionBtn} onPress={handleActionCover}>
                  <Ionicons name="bandage-outline" size={18} color="#e5e7eb" />
                  <Text style={styles.actionBtnText}>Cubrir el exceso con otra partida</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.actionBtn} onPress={handleActionMove}>
                <Ionicons name="swap-horizontal-outline" size={18} color="#e5e7eb" />
                <Text style={styles.actionBtnText}>Mover a otra partida</Text>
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

function TargetPickerModal({ visible, onClose, supers, categories, canCreatePool, onPickSuper, onPickCategory, onPickPool }: {
  visible: boolean
  onClose: () => void
  supers: ExpenseSuperCategory[]
  categories: ExpenseCategory[]
  canCreatePool: boolean
  onPickSuper: (s: ExpenseSuperCategory) => void
  onPickCategory: (c: ExpenseCategory) => void
  onPickPool: () => void
}) {
  const empty = supers.length === 0 && categories.length === 0 && !canCreatePool
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Nuevo presupuesto</Text>
          {empty && (
            <Text style={styles.pickerEmpty}>Ya asignaste presupuesto a todo.</Text>
          )}
          <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
            {canCreatePool && (
              <TouchableOpacity style={styles.poolOption} onPress={onPickPool} activeOpacity={0.7}>
                <CategoryIcon icon="layers-outline" color="#a78bfa" size={24} style={{ marginRight: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickerName}>Fondo compartido</Text>
                  <Text style={styles.poolOptionHint}>Varias categorías con un solo monto (p. ej. comida afuera y salidas)</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#a78bfa" />
              </TouchableOpacity>
            )}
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
  groupActions: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 8, marginLeft: 24 },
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
  budgetName: { color: '#e5e7eb', fontSize: 12, fontWeight: '500', flexShrink: 1 },
  budgetNameIndented: { color: '#cbd5e1', fontSize: 11, fontWeight: '400' },
  badge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: '#a78bfa1a',
    borderWidth: 1,
    borderColor: '#a78bfa66',
  },
  badgeText: { color: '#c4b5fd', fontSize: 9, fontWeight: '600' },
  budgetRight: { alignItems: 'flex-end', flexShrink: 0 },
  budgetAmounts: { fontSize: 11, fontWeight: '600' },
  budgetLimit: { color: '#6b7280', fontSize: 10, fontWeight: '400' },
  budgetPct: { fontSize: 11, marginTop: 2 },
  barRowFooter: { marginTop: -4, marginBottom: 4 },
  footerText: { color: '#9ca3af', fontSize: 10, marginTop: 2 },
  footerMoved: { color: '#c4b5fd' },
  spendOnly: { color: '#9ca3af', fontSize: 13, fontWeight: '500', flexShrink: 0 },
  deleteBtn: { marginLeft: 12 },
  warningRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 24, marginBottom: 4 },
  warningText: { color: '#fbbf24', fontSize: 12, flex: 1 },
  transfers: { marginTop: 16, paddingHorizontal: 4 },
  transfersTitle: { color: '#9ca3af', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  transferRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  transferText: { flex: 1, color: '#cbd5e1', fontSize: 13 },
  transferAmount: { color: '#e5e7eb', fontWeight: '700' },
  transferUndo: { color: '#a78bfa', fontSize: 12, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#1f2937', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40 },
  sheetTitle: { color: '#ffffff', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  pickerEmpty: { color: '#6b7280', fontSize: 13, marginBottom: 8 },
  pickerList: { maxHeight: 400 },
  pickerSection: { color: '#6b7280', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 12, marginBottom: 6 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  pickerName: { color: '#e5e7eb', fontSize: 15, fontWeight: '500', flex: 1 },
  poolOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#a78bfa1a',
    borderWidth: 1,
    borderColor: '#a78bfa66',
  },
  poolOptionHint: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
  cancelBtn: { paddingVertical: 12, borderRadius: 10, backgroundColor: '#374151', alignItems: 'center', marginTop: 16 },
  cancelText: { color: '#d1d5db', fontWeight: '600' },
})
