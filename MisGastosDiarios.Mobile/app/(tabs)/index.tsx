import { BudgetLeftCard } from '@/features/budgets/components/BudgetLeftCard'
import { useBudgetStatus } from '@/features/budgets/hooks/useBudgetStatus'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { ExpenseCard, CardPosition, formatDayLabel } from '@/features/expenses/components/ExpenseCard'
import { ExpenseFormModal } from '@/features/expenses/components/ExpenseFormModal'
import { PeriodNavigator } from '@/features/expenses/components/PeriodNavigator'
import { PAYMENT_METHOD_ICONS } from '@/features/expenses/constants/paymentMethods'
import { useDeleteExpense } from '@/features/expenses/hooks/useDeleteExpense'
import { useExpenseCategories } from '@/features/expenses/hooks/useExpenseCategories'
import { useExpenses } from '@/features/expenses/hooks/useExpenses'
import { useExpenseSuperCategories } from '@/features/expenses/hooks/useExpenseSuperCategories'
import { usePaymentMethods } from '@/features/expenses/hooks/usePaymentMethods'
import { Expense } from '@/features/expenses/types'
import { Period, getDateRange, toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { GradientIcon } from '@/components/GradientIcon'
import { usePendingCount } from '@/features/pending/hooks/usePendingCount'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { Calendar } from 'react-native-calendars'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, Stop, LinearGradient as SvgLinearGradient, Text as SvgText, TSpan } from 'react-native-svg'

function buildMarkedDates(start: string, end: string): Record<string, object> {
  if (!start) return {}
  if (!end) return { [start]: { startingDay: true, endingDay: true, color: '#16a34a', textColor: '#fff' } }
  const marks: Record<string, object> = {}
  const cur = new Date(start + 'T00:00:00')
  const last = new Date(end + 'T00:00:00')
  while (cur <= last) {
    const iso = toLocalIsoDate(cur)
    marks[iso] = {
      startingDay: iso === start,
      endingDay: iso === end,
      color: '#16a34a',
      textColor: '#fff',
    }
    cur.setDate(cur.getDate() + 1)
  }
  return marks
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', MXN: 'MX$', PEN: 'S/', COP: '$', ARS: '$', BRL: 'R$',
  CLP: '$', BOB: 'Bs.', UYU: '$U', PYG: '₲', GTQ: 'Q', HNL: 'L',
  NIO: 'C$', CRC: '₡', DOP: 'RD$', EUR: '€', GBP: '£',
}
function currencySymbol(code: string): string {
  return CURRENCY_SYMBOLS[code] ?? code
}

// Sin tildes ni mayúsculas: "cafe" encuentra "Café".
function normalizeSearch(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

function ExpenseItem({ item, localCurrency, onDelete, onEdit, position }: { item: Expense; localCurrency: string; onDelete: () => void; onEdit: () => void; position: CardPosition }) {
  const [showActions, setShowActions] = useState(false)
  const { deleteExpense, isDeleting } = useDeleteExpense()

  function handleDelete() {
    Alert.alert('Eliminar gasto', '¿Estás seguro de que quieres eliminar este gasto?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          setShowActions(false)
          deleteExpense(item.id, onDelete)
        },
      },
    ])
  }

  function handleEdit() {
    setShowActions(false)
    onEdit()
  }
  const color = item.categoryColor ?? '#6b7280'
  const isForeignCurrency = item.currency !== localCurrency
  return (
    <>
      <ExpenseCard
        item={item}
        localCurrency={localCurrency}
        position={position}
        onPress={() => setShowActions(true)}
        isDeleting={isDeleting}
      />

      <Modal
        visible={showActions}
        animationType="slide"
        transparent
        onRequestClose={() => setShowActions(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setShowActions(false)}>
          <Pressable style={styles.sheet} onPress={e => e.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{item.description}</Text>

            <View style={styles.actionInfoBox}>
              <View style={styles.actionInfoRow}>
                <Text style={styles.actionInfoLabel}>Monto</Text>
                <Text style={styles.actionInfoValue}>
                  {currencySymbol(item.currency)}{item.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </Text>
              </View>
              {isForeignCurrency && item.localCurrencyAmount != null && (
                <View style={styles.actionInfoRow}>
                  <Text style={styles.actionInfoLabel}>Equivalente</Text>
                  <Text style={styles.actionInfoValue}>
                    {currencySymbol(localCurrency)}{item.localCurrencyAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </Text>
                </View>
              )}
              <View style={styles.actionInfoRow}>
                <Text style={styles.actionInfoLabel}>Fecha</Text>
                <Text style={styles.actionInfoValue}>{formatDayLabel(item.date.slice(0, 10))}</Text>
              </View>
              {item.categoryName ? (
                <View style={styles.actionInfoRow}>
                  <Text style={styles.actionInfoLabel}>Categoría</Text>
                  <Text style={[styles.actionInfoValue, { color }]}>{item.categoryName}</Text>
                </View>
              ) : null}
              {item.detail ? (
                <View style={styles.actionInfoRow}>
                  <Text style={styles.actionInfoLabel}>Detalle</Text>
                  <Text style={styles.actionInfoValue}>{item.detail}</Text>
                </View>
              ) : null}
            </View>

            <TouchableOpacity style={styles.actionBtn} onPress={handleEdit}>
              <Ionicons name="pencil-outline" size={18} color="#e5e7eb" />
              <Text style={styles.actionBtnText}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDanger]} onPress={handleDelete}>
              <Ionicons name="trash-outline" size={18} color="#fca5a5" />
              <Text style={[styles.actionBtnText, { color: '#fca5a5' }]}>Eliminar</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  )
}

export default function ExpensesScreen() {
  const [period, setPeriod] = useState<Period>('month')
  const [periodOffset, setPeriodOffset] = useState(0)
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([])
  const [useSuperCategories, setUseSuperCategories] = useState(true)
  const [selectedSuperCategoryIds, setSelectedSuperCategoryIds] = useState<number[]>([])
  const [selectedOrphanCategoryIds, setSelectedOrphanCategoryIds] = useState<number[]>([])
  const [selectedNoCategory, setSelectedNoCategory] = useState(false)
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [showPeriodModal, setShowPeriodModal] = useState(false)
  const [rangeStart, setRangeStart] = useState('')
  const [rangeEnd, setRangeEnd] = useState('')
  const [sortBy, setSortBy] = useState<'amount' | 'date' | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)
  const [showDateDropdown, setShowDateDropdown] = useState(false)
  const [selectedPaymentMethodIds, setSelectedPaymentMethodIds] = useState<number[]>([])
  const [selectedNoPaymentMethod, setSelectedNoPaymentMethod] = useState(false)
  const [showPaymentMethodDropdown, setShowPaymentMethodDropdown] = useState(false)
  const [summaryExpanded, setSummaryExpanded] = useState(false)
  const [search, setSearch] = useState('')

  function toggleId(ids: number[], id: number): number[] {
    return ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]
  }

  function handleSort(key: 'amount' | 'date') {
    if (sortBy !== key) {
      setSortBy(key)
      setSortDir('desc')
    } else if (sortDir === 'desc') {
      setSortDir('asc')
    } else {
      setSortBy(null)
      setSortDir('desc')
    }
  }
  const insets = useSafeAreaInsets()
  const { localCurrency } = useUserSettings()
  const { categories, refetch: refetchCategories } = useExpenseCategories()
  const { superCategories, refetch: refetchSuperCategories } = useExpenseSuperCategories()
  const paymentMethods = usePaymentMethods()

  const [startDate, endDate] = useMemo(() => {
    if (period === 'custom' && customStart && customEnd) return [customStart, customEnd]
    return getDateRange(period, periodOffset)
  }, [period, periodOffset, customStart, customEnd])

  const { data, isLoading, error, refetch } = useExpenses(startDate, endDate)
  const { status: budgetStatus, refetch: refetchBudgetStatus } = useBudgetStatus()

  useFocusEffect(useCallback(() => {
    refetch()
    refetchCategories()
    refetchSuperCategories()
    refetchBudgetStatus()
  }, [refetch, refetchCategories, refetchSuperCategories, refetchBudgetStatus]))

  const orphanCategories = useMemo(() => {
    const idsInSuperCats = new Set(superCategories.flatMap(s => s.categories.map(c => c.id)))
    return categories.filter(c => !idsInSuperCats.has(c.id))
  }, [categories, superCategories])

  const categoryFilteredData = useMemo(() => {
    if (!useSuperCategories) {
      if (selectedCategoryIds.length > 0 || selectedNoCategory)
        return data.filter(e =>
          (e.categoryId != null && selectedCategoryIds.includes(e.categoryId)) ||
          (selectedNoCategory && e.categoryId == null)
        )
      return data
    }
    // Modo supercategorías
    const hasSuperSel = selectedSuperCategoryIds.length > 0
    const hasOrphanSel = selectedOrphanCategoryIds.length > 0
    if (!hasSuperSel && !hasOrphanSel && !selectedNoCategory) return data

    const superCatIds = new Set(
      superCategories
        .filter(s => selectedSuperCategoryIds.includes(s.id))
        .flatMap(s => s.categories.map(c => c.id))
    )
    return data.filter(e =>
      (e.categoryId != null && superCatIds.has(e.categoryId)) ||
      (e.categoryId != null && selectedOrphanCategoryIds.includes(e.categoryId)) ||
      (selectedNoCategory && e.categoryId == null)
    )
  }, [data, useSuperCategories, selectedCategoryIds, selectedSuperCategoryIds, selectedOrphanCategoryIds, selectedNoCategory, superCategories])

  const paymentMethodFilteredData = useMemo(() => {
    if (selectedPaymentMethodIds.length === 0 && !selectedNoPaymentMethod) return categoryFilteredData
    return categoryFilteredData.filter(e =>
      (e.paymentMethodId != null && selectedPaymentMethodIds.includes(e.paymentMethodId)) ||
      (selectedNoPaymentMethod && e.paymentMethodId == null)
    )
  }, [categoryFilteredData, selectedPaymentMethodIds, selectedNoPaymentMethod])

  // Busca en los gastos del período elegido, como los demás filtros: el total también se ajusta.
  const filteredData = useMemo(() => {
    const query = normalizeSearch(search)
    if (!query) return paymentMethodFilteredData
    return paymentMethodFilteredData.filter(e => normalizeSearch(e.description).includes(query))
  }, [paymentMethodFilteredData, search])

  const paymentMethodFilterCount = selectedPaymentMethodIds.length + (selectedNoPaymentMethod ? 1 : 0)

  const sections = useMemo(() => {
    if (sortBy === 'amount') {
      const sorted = [...filteredData].sort((a, b) =>
        sortDir === 'desc' ? b.amount - a.amount : a.amount - b.amount
      )
      return [{ title: '', data: sorted }]
    }

    const groups = filteredData.reduce<{ title: string; data: Expense[] }[]>((acc, e) => {
      const day = e.date.slice(0, 10)
      const existing = acc.find(g => g.title === day)
      if (existing) existing.data.push(e)
      else acc.push({ title: day, data: [e] })
      return acc
    }, [])

    if (sortBy === 'date' && sortDir === 'asc') {
      return groups.reverse().map(s => ({ ...s, data: [...s.data].reverse() }))
    }

    return groups
  }, [filteredData, sortBy, sortDir])

  const currencyTotals = useMemo(() =>
    filteredData.reduce<Record<string, number>>((acc, e) => {
      acc[e.currency] = (acc[e.currency] ?? 0) + e.amount
      return acc
    }, {}),
  [filteredData])

  const currencyEntries = Object.entries(currencyTotals)

  const breakdownEntries = useMemo<Array<[string, number]>>(() => {
    const currencies = new Set<string>([localCurrency, 'USD'])
    Object.keys(currencyTotals).forEach(c => currencies.add(c))
    return Array.from(currencies).map(c => [c, currencyTotals[c] ?? 0])
  }, [currencyTotals, localCurrency])

  const grandTotalLocal = useMemo(() => {
    const local = filteredData.filter(e => e.currency === localCurrency).reduce((s, e) => s + e.amount, 0)
    const foreign = filteredData.filter(e => e.currency !== localCurrency).reduce((s, e) => s + (e.localCurrencyAmount ?? 0), 0)
    const hasUnknown = filteredData.some(e => e.currency !== localCurrency && e.localCurrencyAmount == null)
    return { total: local + foreign, hasUnknown }
  }, [filteredData, localCurrency])

  const hasMultiCurrency = currencyEntries.length > 1

  const dateTriggerLabel = useMemo(() => {
    if (period === 'today') return 'Hoy'
    if (period === 'custom') return `${formatDayLabel(customStart)} – ${formatDayLabel(customEnd)}`
    if (period === 'week') {
      if (periodOffset === 0) return 'Esta semana'
      return `${formatDayLabel(startDate)} – ${formatDayLabel(endDate)}`
    }
    const d = new Date(startDate + 'T00:00:00')
    const label = d.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
    return label.charAt(0).toUpperCase() + label.slice(1)
  }, [period, periodOffset, customStart, customEnd, startDate, endDate])

  const totalSelectedCategories = useSuperCategories
    ? selectedSuperCategoryIds.length + selectedOrphanCategoryIds.length + (selectedNoCategory ? 1 : 0)
    : selectedCategoryIds.length + (selectedNoCategory ? 1 : 0)

  const allCategoriesSelected = useSuperCategories
    ? (superCategories.length + orphanCategories.length) > 0
        && selectedSuperCategoryIds.length === superCategories.length
        && selectedOrphanCategoryIds.length === orphanCategories.length
    : categories.length > 0 && selectedCategoryIds.length === categories.length

  const categoryFilterActive = totalSelectedCategories > 0 && !allCategoriesSelected

  const categoryTriggerLabel = useMemo(() => {
    if (totalSelectedCategories === 0 || allCategoriesSelected) return 'Todas las categorías'
    if (totalSelectedCategories === 1) {
      if (selectedNoCategory) return 'Sin categoría'
      if (useSuperCategories) {
        if (selectedSuperCategoryIds.length === 1) {
          return superCategories.find(s => s.id === selectedSuperCategoryIds[0])?.name ?? 'Categorías'
        }
        return orphanCategories.find(c => c.id === selectedOrphanCategoryIds[0])?.name ?? 'Categorías'
      }
      return categories.find(c => c.id === selectedCategoryIds[0])?.name ?? 'Categorías'
    }
    return `${totalSelectedCategories} seleccionadas`
  }, [totalSelectedCategories, allCategoriesSelected, useSuperCategories, selectedSuperCategoryIds, selectedOrphanCategoryIds, selectedCategoryIds, selectedNoCategory, superCategories, orphanCategories, categories])

  const router = useRouter()
  const { count: pendingCount } = usePendingCount()

  function clearCategorySelections() {
    setSelectedCategoryIds([])
    setSelectedSuperCategoryIds([])
    setSelectedOrphanCategoryIds([])
    setSelectedNoCategory(false)
  }

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      <View style={[styles.flex, { paddingBottom: 84 }]}>
      <SectionList
        sections={sections}
        keyExtractor={item => String(item.id)}
        renderItem={({ item, index, section }) => {
          const total = section.data.length
          const position: CardPosition =
            total === 1 ? 'only' :
            index === 0 ? 'first' :
            index === total - 1 ? 'last' : 'middle'
          return (
            <ExpenseItem
              item={item}
              localCurrency={localCurrency}
              onDelete={refetch}
              onEdit={() => setEditingExpense(item)}
              position={position}
            />
          )
        }}
        renderSectionHeader={({ section: { title } }) =>
          title ? <Text style={styles.dayHeader}>{formatDayLabel(title)}</Text> : null
        }
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        SectionSeparatorComponent={() => <View style={styles.sectionSeparator} />}
        ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
        ListHeaderComponent={
          <View>
            {/* Dropdowns: categoría + fecha */}
            <View style={styles.dropdownRow}>
              <TouchableOpacity
                style={[styles.dropdownTrigger, categoryFilterActive && styles.dropdownTriggerActive]}
                onPress={() => setShowCategoryDropdown(true)}
                activeOpacity={0.7}
              >
                <GradientIcon name="pricetags-outline" size={16} />
                <Text
                  style={[styles.dropdownTriggerLabel, categoryFilterActive && styles.dropdownTriggerLabelActive]}
                  numberOfLines={1}
                >
                  {categoryTriggerLabel}
                </Text>
                <Ionicons name="chevron-down" size={16} color={categoryFilterActive ? '#4ade80' : '#9ca3af'} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.dropdownTrigger, period !== 'month' && styles.dropdownTriggerActive]}
                onPress={() => setShowDateDropdown(true)}
                activeOpacity={0.7}
              >
                <GradientIcon name="calendar-outline" size={16} />
                <Text
                  style={[styles.dropdownTriggerLabel, period !== 'month' && styles.dropdownTriggerLabelActive]}
                  numberOfLines={1}
                >
                  {dateTriggerLabel}
                </Text>
                <Ionicons name="chevron-down" size={16} color={period !== 'month' ? '#4ade80' : '#9ca3af'} />
              </TouchableOpacity>

              {/* Solo el ícono: con tres filtros de ancho completo no entran las etiquetas. */}
              <TouchableOpacity
                style={[styles.paymentMethodTrigger, paymentMethodFilterCount > 0 && styles.dropdownTriggerActive]}
                onPress={() => setShowPaymentMethodDropdown(true)}
                activeOpacity={0.7}
                accessibilityLabel="Filtrar por medio de pago"
              >
                <GradientIcon name="card-outline" size={16} />
                {paymentMethodFilterCount > 0 && (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{paymentMethodFilterCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Buscador por descripción */}
            <View style={[styles.searchBox, search.length > 0 && styles.dropdownTriggerActive]}>
              <Ionicons name="search-outline" size={16} color="#9ca3af" />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar por descripción"
                placeholderTextColor="#6b7280"
                autoCorrect={false}
                returnKeyType="search"
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')} hitSlop={8} accessibilityLabel="Borrar búsqueda">
                  <Ionicons name="close-circle" size={18} color="#9ca3af" />
                </TouchableOpacity>
              )}
            </View>

            {/* Estado: cargando */}
            {isLoading && data.length === 0 && (
              <View style={styles.centeredHeader}>
                <ActivityIndicator size="large" color="#4ade80" />
              </View>
            )}

            {/* Estado: error */}
            {!isLoading && error && (
              <View style={styles.centeredHeader}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Estado: vacío */}
            {!isLoading && !error && filteredData.length === 0 && (
              <View style={styles.centeredHeader}>
                <Text style={styles.emptyText}>
                  {normalizeSearch(search) ? `Sin gastos que coincidan con «${search.trim()}»` : 'Sin gastos en este período'}
                </Text>
              </View>
            )}

            {/* Tarjeta resumen */}
            {!error && filteredData.length > 0 && (
              <LinearGradient
                colors={['#20458a', 'rgba(16,25,64,0.5)', 'rgba(13,20,44,0)', 'rgba(13,20,44,0)', 'rgba(41,24,67,0.5)', '#3a184c']}
                locations={[0, 0.15, 0.30, 0.70, 0.95, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.summaryCard}
              >
                <Text style={styles.summaryPeriodLabel}>Total de gastos</Text>

                <View style={styles.summaryHeader}>
                  <View style={styles.summaryAmountSvgWrap}>
                    <Svg width="100%" height="100%">
                      <Defs>
                        <SvgLinearGradient id="amountGrad" x1="0" y1="0" x2="1" y2="1">
                          <Stop offset="0" stopColor="#60a5fa" />
                          <Stop offset="0.6" stopColor="#a78bfa" />
                          <Stop offset="1" stopColor="#a78bfa" />
                        </SvgLinearGradient>
                      </Defs>
                      <SvgText
                        fontSize="34"
                        fontWeight="700"
                        x="0"
                        y="36"
                      >
                        <TSpan fill="#60a5fa">{currencySymbol(localCurrency)}</TSpan>
                        <TSpan fill="url(#amountGrad)">{grandTotalLocal.total.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{grandTotalLocal.hasUnknown ? ' ~' : ''}</TSpan>
                      </SvgText>
                    </Svg>
                  </View>
                  <View style={styles.summaryWalletCircle}>
                    <GradientIcon name="wallet-outline" size={42} />
                  </View>
                </View>

                <View style={styles.summarySeparator} />
                <TouchableOpacity
                  style={styles.summaryToggleRow}
                  onPress={() => setSummaryExpanded(v => !v)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.summaryToggleText}>Desglose por moneda</Text>
                  <Ionicons
                    name={summaryExpanded ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color="#9ca3af"
                  />
                </TouchableOpacity>
                {summaryExpanded && (
                  <View style={styles.summaryBreakdown}>
                    {breakdownEntries.map(([currency, total]) => (
                      <View key={currency} style={styles.summaryRow}>
                        <Text style={styles.summaryRowLabel}>Total {currency}</Text>
                        <Text style={styles.summaryRowValue}>
                          {currencySymbol(currency)}{total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </LinearGradient>
            )}

            {/* Consumos detectados en el correo del banco, esperando categoría */}
            {pendingCount > 0 && (
              <TouchableOpacity
                style={styles.pendingBanner}
                onPress={() => router.push('/pending')}
                activeOpacity={0.8}
              >
                <View style={styles.pendingBannerIcon}>
                  <Ionicons name="mail-unread-outline" size={16} color="#a78bfa" />
                </View>
                <Text style={styles.pendingBannerText}>
                  {pendingCount === 1
                    ? '1 consumo por revisar'
                    : `${pendingCount} consumos por revisar`}
                </Text>
                <Ionicons name="chevron-forward" size={16} color="#a78bfa" />
              </TouchableOpacity>
            )}

            {/* Lo que le queda hoy en sus presupuestos variables (la semana o el mes) */}
            <BudgetLeftCard
              status={budgetStatus}
              symbol={currencySymbol(localCurrency)}
              onPress={() => router.navigate('/budgets')}
            />

            {/* Botones de sort */}
            <View style={styles.sortRow}>
              <PeriodNavigator
                period={period}
                offset={periodOffset}
                onChange={setPeriodOffset}
                style={{ flex: 1, marginBottom: 0, paddingVertical: 4 }}
              />
              <TouchableOpacity
                style={[styles.sortBtn, sortBy === 'date' && styles.sortBtnActive]}
                onPress={() => handleSort('date')}
              >
                <GradientIcon name="calendar-outline" size={12} />
                <Text style={[styles.sortText, sortBy === 'date' && styles.sortTextActive]}>Fecha</Text>
                <Ionicons
                  name={sortBy === 'date' ? (sortDir === 'desc' ? 'arrow-down' : 'arrow-up') : 'swap-vertical-outline'}
                  size={12}
                  color="#ffffff"
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.sortBtn, sortBy === 'amount' && styles.sortBtnActive]}
                onPress={() => handleSort('amount')}
              >
                <GradientIcon name="cash-outline" size={12} />
                <Text style={[styles.sortText, sortBy === 'amount' && styles.sortTextActive]}>Monto</Text>
                <Ionicons
                  name={sortBy === 'amount' ? (sortDir === 'desc' ? 'arrow-down' : 'arrow-up') : 'swap-vertical-outline'}
                  size={12}
                  color="#ffffff"
                />
              </TouchableOpacity>
            </View>
          </View>
        }
      />
      {isLoading && data.length > 0 && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <View style={styles.loadingPill}>
            <ActivityIndicator size="small" color="#4ade80" />
            <Text style={styles.loadingPillText}>Actualizando…</Text>
          </View>
        </View>
      )}
      {editingExpense && (
        <ExpenseFormModal
          visible={true}
          expense={editingExpense}
          localCurrency={localCurrency}
          onClose={() => setEditingExpense(null)}
          onSuccess={() => { setEditingExpense(null); refetch() }}
        />
      )}

      {/* Bottom sheet: filtro de categorías */}
      <Modal
        visible={showCategoryDropdown}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCategoryDropdown(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setShowCategoryDropdown(false)}>
          <Pressable style={styles.sheet} onPress={e => e.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Categorías</Text>

            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => {
                setUseSuperCategories(v => !v)
                clearCategorySelections()
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.checkbox, useSuperCategories && styles.checkboxChecked]}>
                {useSuperCategories && <Text style={styles.checkboxTick}>✓</Text>}
              </View>
              <Text style={styles.checkboxLabel}>Mostrar super categorías</Text>
            </TouchableOpacity>

            <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.categoryRow} showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                style={[styles.categoryChip,
                  selectedNoCategory && styles.categoryChipActive,
                  selectedNoCategory && { backgroundColor: '#6b728033', borderColor: '#6b7280' }]}
                onPress={() => setSelectedNoCategory(v => !v)}
              >
                <Ionicons name="help-circle-outline" size={18} color="#9ca3af" />
                <Text style={[styles.categoryChipText, selectedNoCategory && { color: '#9ca3af' }]}>
                  Sin categoría
                </Text>
              </TouchableOpacity>

              {!useSuperCategories && categories.map(c => (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.categoryChip,
                    selectedCategoryIds.includes(c.id) && styles.categoryChipActive,
                    selectedCategoryIds.includes(c.id) && { backgroundColor: c.color + '33', borderColor: c.color }]}
                  onPress={() => setSelectedCategoryIds(ids => toggleId(ids, c.id))}
                >
                  <CategoryIcon icon={c.icon} color={c.color} size={18} />
                  <Text style={[styles.categoryChipText, selectedCategoryIds.includes(c.id) && { color: c.color }]}>
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}

              {useSuperCategories && superCategories.map(s => (
                <TouchableOpacity
                  key={`sc-${s.id}`}
                  style={[styles.categoryChip,
                    selectedSuperCategoryIds.includes(s.id) && styles.categoryChipActive,
                    selectedSuperCategoryIds.includes(s.id) && { backgroundColor: s.color + '33', borderColor: s.color }]}
                  onPress={() => setSelectedSuperCategoryIds(ids => toggleId(ids, s.id))}
                >
                  <CategoryIcon icon={s.icon} color={s.color} size={18} />
                  <Text style={[styles.categoryChipText, selectedSuperCategoryIds.includes(s.id) && { color: s.color }]}>
                    {s.name}
                  </Text>
                </TouchableOpacity>
              ))}

              {useSuperCategories && orphanCategories.map(c => (
                <TouchableOpacity
                  key={`cat-${c.id}`}
                  style={[styles.categoryChip,
                    selectedOrphanCategoryIds.includes(c.id) && styles.categoryChipActive,
                    selectedOrphanCategoryIds.includes(c.id) && { backgroundColor: c.color + '33', borderColor: c.color }]}
                  onPress={() => setSelectedOrphanCategoryIds(ids => toggleId(ids, c.id))}
                >
                  <CategoryIcon icon={c.icon} color={c.color} size={18} />
                  <Text style={[styles.categoryChipText, selectedOrphanCategoryIds.includes(c.id) && { color: c.color }]}>
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity style={styles.sheetSecondaryBtn} onPress={clearCategorySelections}>
                <Text style={styles.sheetSecondaryText}>Limpiar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sheetPrimaryBtn} onPress={() => setShowCategoryDropdown(false)}>
                <Text style={styles.sheetPrimaryText}>Listo</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Bottom sheet: filtro de medios de pago */}
      <Modal
        visible={showPaymentMethodDropdown}
        animationType="slide"
        transparent
        onRequestClose={() => setShowPaymentMethodDropdown(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setShowPaymentMethodDropdown(false)}>
          <Pressable style={styles.sheet} onPress={e => e.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Medios de pago</Text>

            <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.categoryRow} showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                style={[styles.categoryChip, selectedNoPaymentMethod && styles.categoryChipActive]}
                onPress={() => setSelectedNoPaymentMethod(v => !v)}
              >
                <Ionicons name="help-circle-outline" size={18} color={selectedNoPaymentMethod ? '#4ade80' : '#9ca3af'} />
                <Text style={[styles.categoryChipText, selectedNoPaymentMethod && styles.categoryChipTextActive]}>
                  Sin medio de pago
                </Text>
              </TouchableOpacity>

              {paymentMethods.map(m => {
                const active = selectedPaymentMethodIds.includes(m.id)
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[styles.categoryChip, active && styles.categoryChipActive]}
                    onPress={() => setSelectedPaymentMethodIds(ids => toggleId(ids, m.id))}
                  >
                    <Ionicons name={PAYMENT_METHOD_ICONS[m.type]} size={18} color={active ? '#4ade80' : '#9ca3af'} />
                    <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>{m.name}</Text>
                  </TouchableOpacity>
                )
              })}
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.sheetSecondaryBtn}
                onPress={() => {
                  setSelectedPaymentMethodIds([])
                  setSelectedNoPaymentMethod(false)
                }}
              >
                <Text style={styles.sheetSecondaryText}>Limpiar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sheetPrimaryBtn} onPress={() => setShowPaymentMethodDropdown(false)}>
                <Text style={styles.sheetPrimaryText}>Listo</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Bottom sheet: filtro de fecha */}
      <Modal
        visible={showDateDropdown}
        animationType="slide"
        transparent
        onRequestClose={() => setShowDateDropdown(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setShowDateDropdown(false)}>
          <Pressable style={styles.sheet} onPress={e => e.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Período</Text>

            {(['today', 'week', 'month', 'custom'] as Period[]).map(p => {
              const label = p === 'today' ? 'Hoy' : p === 'week' ? 'Semana' : p === 'month' ? 'Mes' : 'Periodo'
              const active = period === p
              return (
                <TouchableOpacity
                  key={p}
                  style={[styles.dateOption, active && styles.dateOptionActive]}
                  onPress={() => {
                    setShowDateDropdown(false)
                    if (p === 'custom') {
                      setShowPeriodModal(true)
                    } else {
                      setPeriod(p)
                      setPeriodOffset(0)
                      clearCategorySelections()
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.dateOptionText, active && styles.dateOptionTextActive]}>{label}</Text>
                  {active && <Ionicons name="checkmark" size={18} color="#4ade80" />}
                </TouchableOpacity>
              )
            })}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showPeriodModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowPeriodModal(false)}
      >
        <View style={styles.periodOverlay}>
          <View style={styles.periodSheet}>
            <Text style={styles.periodTitle}>Seleccionar periodo</Text>
            <Text style={styles.periodHint}>
              {!rangeStart
                ? 'Toca el día de inicio'
                : !rangeEnd
                ? 'Toca el día de fin'
                : `${rangeStart}  →  ${rangeEnd}`}
            </Text>
            <Calendar
              markingType="period"
              markedDates={buildMarkedDates(rangeStart, rangeEnd)}
              onDayPress={(day: { dateString: string }) => {
                if (!rangeStart || (rangeStart && rangeEnd)) {
                  setRangeStart(day.dateString)
                  setRangeEnd('')
                } else {
                  if (day.dateString < rangeStart) {
                    setRangeEnd(rangeStart)
                    setRangeStart(day.dateString)
                  } else {
                    setRangeEnd(day.dateString)
                  }
                }
              }}
              theme={{
                backgroundColor: '#1f2937',
                calendarBackground: '#1f2937',
                dayTextColor: '#f9fafb',
                monthTextColor: '#ffffff',
                arrowColor: '#4ade80',
                todayTextColor: '#4ade80',
                textDisabledColor: '#4b5563',
                selectedDayBackgroundColor: '#16a34a',
              }}
            />
            <View style={styles.periodActions}>
              <TouchableOpacity
                style={styles.periodCancelBtn}
                onPress={() => {
                  setRangeStart('')
                  setRangeEnd('')
                  setShowPeriodModal(false)
                }}
              >
                <Text style={styles.periodCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.periodApplyBtn, (!rangeStart || !rangeEnd) && styles.periodApplyBtnDisabled]}
                disabled={!rangeStart || !rangeEnd}
                onPress={() => {
                  setCustomStart(rangeStart)
                  setCustomEnd(rangeEnd)
                  setPeriod('custom')
                  setSelectedCategoryIds([])
                  setSelectedSuperCategoryIds([])
                  setSelectedOrphanCategoryIds([])
                  setShowPeriodModal(false)
                }}
              >
                <Text style={styles.periodApplyText}>Aplicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      </View>
    </View>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  dropdownRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    gap: 8,
  },
  dropdownTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#374151',
    gap: 8,
  },
  dropdownTriggerActive: {
    borderColor: '#16a34a',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
  },
  searchInput: {
    flex: 1,
    color: '#e5e7eb',
    fontSize: 14,
    paddingVertical: 8,
  },
  paymentMethodTrigger: {
    width: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
  },
  filterBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
  dropdownTriggerLabel: {
    color: '#e5e7eb',
    fontSize: 9,
    fontWeight: '500',
    flex: 1,
  },
  dropdownTriggerLabelActive: {
    color: '#4ade80',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#1f2937',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    maxHeight: '85%',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#4b5563',
    marginBottom: 12,
  },
  sheetTitle: {
    color: '#f9fafb',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  sheetScroll: {
    maxHeight: 320,
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  sheetSecondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#374151',
    alignItems: 'center',
  },
  sheetSecondaryText: {
    color: '#d1d5db',
    fontWeight: '600',
  },
  sheetPrimaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#16a34a',
    alignItems: 'center',
  },
  sheetPrimaryText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  dateOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#374151',
    backgroundColor: '#111827',
    marginBottom: 8,
  },
  dateOptionActive: {
    borderColor: '#16a34a',
    backgroundColor: '#16a34a22',
  },
  dateOptionText: {
    color: '#e5e7eb',
    fontSize: 15,
    fontWeight: '500',
  },
  dateOptionTextActive: {
    color: '#4ade80',
  },
  centeredHeader: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  loadingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(7,23,52,0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  loadingPillText: { color: '#cbd5e1', fontSize: 13, fontWeight: '600' },
  errorText: {
    color: '#f87171',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 14,
  },
  list: {
    padding: 12,
  },
  dayHeader: {
    color: '#6b7280',
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 0.8,
    marginBottom: 0,
    marginTop: 4,
  },
  sectionSeparator: { height: 16 },
  itemSeparator: { height: 0 },
  summaryCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#3730a366',
    overflow: 'hidden',
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 2,
  },
  summaryAmountLarge: { color: '#60a5fa', fontSize: 30, fontWeight: '700' },
  summaryAmountSvgWrap: { flex: 1, height: 44 },
  summaryChevronCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryWalletCircle: {
    position: 'absolute',
    right: 0,
    top: '50%',
    marginTop: -39,
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryPeriodLabel: { color: '#9ca3af', fontSize: 12, marginBottom: 4 },
  summaryBreakdown: {
    marginTop: 8,
    gap: 4,
  },
  summarySeparator: {
    height: 1,
    width: '50%',
    backgroundColor: '#3730a366',
    marginTop: 12,
    marginBottom: 8,
  },
  summaryToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    width: '50%',
  },
  summaryToggleText: {
    color: '#9ca3af',
    fontSize: 11,
    fontWeight: '500',
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryRowLabel: { color: '#dbeafe', fontSize: 13 },
  summaryRowValue: { color: '#ffffff', fontSize: 13 },
  actionInfoBox: {
    backgroundColor: '#111827',
    borderRadius: 10,
    padding: 12,
    gap: 8,
    marginBottom: 16,
  },
  actionInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  actionInfoLabel: { color: '#9ca3af', fontSize: 13 },
  actionInfoValue: { color: '#e5e7eb', fontSize: 13, fontWeight: '500', flexShrink: 1, textAlign: 'right' },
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
  actionBtnDanger: {
    borderColor: '#7f1d1d',
    backgroundColor: '#7f1d1d22',
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingBottom: 8,
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
    backgroundColor: '#1f2937', borderWidth: 1, borderColor: '#374151',
    flexShrink: 0,
  },
  categoryChipActive: { backgroundColor: '#16a34a22', borderColor: '#16a34a' },
  categoryChipDot: { width: 8, height: 8, borderRadius: 4 },
  categoryChipText: { color: '#9ca3af', fontSize: 13, fontWeight: '500' },
  categoryChipTextActive: { color: '#4ade80' },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#374151',
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  checkboxTick: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
  },
  checkboxLabel: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '500',
  },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#a78bfa1a',
    borderWidth: 1,
    borderColor: '#a78bfa66',
  },
  pendingBannerIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#a78bfa22',
  },
  pendingBannerText: { flex: 1, color: '#c4b5fd', fontSize: 13, fontWeight: '600' },
  sortRow: {
    flexDirection: 'row',
    paddingBottom: 8,
    gap: 8,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#374151',
  },
  sortBtnActive: {
    borderColor: '#16a34a',
  },
  sortText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '500',
  },
  sortTextActive: {
    color: '#ffffff',
  },
  periodOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  periodSheet: {
    backgroundColor: '#1f2937',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: 36,
  },
  periodTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 4,
  },
  periodHint: {
    color: '#9ca3af',
    fontSize: 13,
    marginBottom: 12,
  },
  periodActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  periodCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#374151',
    alignItems: 'center',
  },
  periodCancelText: {
    color: '#d1d5db',
    fontWeight: '600',
  },
  periodApplyBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#16a34a',
    alignItems: 'center',
  },
  periodApplyBtnDisabled: {
    backgroundColor: '#374151',
  },
  periodApplyText: {
    color: '#ffffff',
    fontWeight: '600',
  },
})
