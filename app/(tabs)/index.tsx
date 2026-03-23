import { useState, useMemo, useCallback } from 'react'
import { useFocusEffect } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import {
  ActivityIndicator,
  Modal,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { Calendar } from 'react-native-calendars'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { useExpenses } from '@/features/expenses/hooks/useExpenses'
import { useDeleteExpense } from '@/features/expenses/hooks/useDeleteExpense'
import { useExpenseCategories } from '@/features/expenses/hooks/useExpenseCategories'
import { useExpenseSuperCategories } from '@/features/expenses/hooks/useExpenseSuperCategories'
import { Expense } from '@/features/expenses/types'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'
import { CreateExpenseModal } from '@/features/expenses/components/CreateExpenseModal'
import { EditExpenseModal } from '@/features/expenses/components/EditExpenseModal'
import { ImportFromPhotoModal } from '@/features/expenses/components/ImportFromPhotoModal'

type Period = 'today' | 'week' | 'month' | 'custom'

function buildMarkedDates(start: string, end: string): Record<string, object> {
  if (!start) return {}
  if (!end) return { [start]: { startingDay: true, endingDay: true, color: '#16a34a', textColor: '#fff' } }
  const marks: Record<string, object> = {}
  const cur = new Date(start + 'T00:00:00')
  const last = new Date(end + 'T00:00:00')
  while (cur <= last) {
    const iso = cur.toISOString().split('T')[0]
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

function formatDayLabel(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric'
  return d.toLocaleDateString('es-MX', opts).toUpperCase()
}

function todayRange(): [string, string] {
  const d = new Date()
  const iso = d.toISOString().split('T')[0]
  return [iso, iso]
}

function thisWeekRange(): [string, string] {
  const now = new Date()
  const day = now.getDay()
  const diffToMonday = (day === 0 ? -6 : 1 - day)
  const monday = new Date(now)
  monday.setDate(now.getDate() + diffToMonday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return [monday.toISOString().split('T')[0], sunday.toISOString().split('T')[0]]
}

function currentMonthRange(): [string, string] {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  return [start.toISOString().split('T')[0], end.toISOString().split('T')[0]]
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', MXN: 'MX$', PEN: 'S/', COP: '$', ARS: '$', BRL: 'R$',
  CLP: '$', BOB: 'Bs.', UYU: '$U', PYG: '₲', GTQ: 'Q', HNL: 'L',
  NIO: 'C$', CRC: '₡', DOP: 'RD$', EUR: '€', GBP: '£',
}
function currencySymbol(code: string): string {
  return CURRENCY_SYMBOLS[code] ?? code
}

function ExpenseItem({ item, localCurrency, onDelete, onEdit }: { item: Expense; localCurrency: string; onDelete: () => void; onEdit: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { deleteExpense, isDeleting } = useDeleteExpense()
  const color = item.categoryColor ?? '#6b7280'
  const isForeignCurrency = item.currency !== localCurrency
  return (
    <View style={[styles.card, isDeleting && { opacity: 0.5 }]}>
      <View style={styles.leftCol}>
        <Text style={styles.description} numberOfLines={1}>{item.description}</Text>
        {item.detail ? <Text style={styles.detail} numberOfLines={1}>{item.detail}</Text> : null}
        {item.categoryName ? (
          <View style={[styles.badge, { backgroundColor: color + '22', borderWidth: 1, borderColor: color + '44' }]}>
            <View style={[styles.badgeDot, { backgroundColor: color }]} />
            <Text style={[styles.badgeText, { color }]}>{item.categoryName}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.rightCol}>
        <View style={styles.deleteArea}>
          {isDeleting ? (
            <ActivityIndicator size="small" color="#dc2626" />
          ) : confirmDelete ? (
            <>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setConfirmDelete(false)}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={() => deleteExpense(item.id, onDelete)}
              >
                <Text style={styles.confirmBtnText}>Eliminar</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity onPress={onEdit} style={{ marginRight: 8 }}>
                <Ionicons name="pencil-outline" size={18} color="#6b7280" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setConfirmDelete(true)}>
                <Ionicons name="trash-outline" size={18} color="#6b7280" />
              </TouchableOpacity>
            </>
          )}
        </View>
        <Text style={styles.amount} numberOfLines={2}>
          {isForeignCurrency && item.localCurrencyAmount != null
            ? <Text style={styles.conversion}>({currencySymbol(localCurrency)}{item.localCurrencyAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}) </Text>
            : null}
          {currencySymbol(item.currency)}{item.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
        </Text>
      </View>
    </View>
  )
}

export default function ExpensesScreen() {
  const [period, setPeriod] = useState<Period>('month')
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([])
  const [useSuperCategories, setUseSuperCategories] = useState(true)
  const [selectedSuperCategoryIds, setSelectedSuperCategoryIds] = useState<number[]>([])
  const [selectedOrphanCategoryIds, setSelectedOrphanCategoryIds] = useState<number[]>([])
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [showPeriodModal, setShowPeriodModal] = useState(false)
  const [rangeStart, setRangeStart] = useState('')
  const [rangeEnd, setRangeEnd] = useState('')
  const [sortBy, setSortBy] = useState<'amount' | 'date' | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [showModal, setShowModal] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)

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

  const [startDate, endDate] = useMemo(() => {
    if (period === 'today') return todayRange()
    if (period === 'week') return thisWeekRange()
    if (period === 'custom' && customStart && customEnd) return [customStart, customEnd]
    return currentMonthRange()
  }, [period, customStart, customEnd])

  const { data, isLoading, error, refetch } = useExpenses(startDate, endDate)

  useFocusEffect(useCallback(() => {
    refetch()
    refetchCategories()
    refetchSuperCategories()
  }, [refetch, refetchCategories, refetchSuperCategories]))

  const orphanCategories = useMemo(() => {
    const idsInSuperCats = new Set(superCategories.flatMap(s => s.categories.map(c => c.id)))
    return categories.filter(c => !idsInSuperCats.has(c.id))
  }, [categories, superCategories])

  const filteredData = useMemo(() => {
    if (!useSuperCategories) {
      if (selectedCategoryIds.length > 0)
        return data.filter(e => e.categoryId != null && selectedCategoryIds.includes(e.categoryId))
      return data
    }
    // Modo supercategorías
    const hasSuperSel = selectedSuperCategoryIds.length > 0
    const hasOrphanSel = selectedOrphanCategoryIds.length > 0
    if (!hasSuperSel && !hasOrphanSel) return data

    const superCatIds = new Set(
      superCategories
        .filter(s => selectedSuperCategoryIds.includes(s.id))
        .flatMap(s => s.categories.map(c => c.id))
    )
    return data.filter(e =>
      (e.categoryId != null && superCatIds.has(e.categoryId)) ||
      (e.categoryId != null && selectedOrphanCategoryIds.includes(e.categoryId))
    )
  }, [data, useSuperCategories, selectedCategoryIds, selectedSuperCategoryIds, selectedOrphanCategoryIds, superCategories])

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

  const grandTotalLocal = useMemo(() => {
    const local = filteredData.filter(e => e.currency === localCurrency).reduce((s, e) => s + e.amount, 0)
    const foreign = filteredData.filter(e => e.currency !== localCurrency).reduce((s, e) => s + (e.localCurrencyAmount ?? 0), 0)
    const hasUnknown = filteredData.some(e => e.currency !== localCurrency && e.localCurrencyAmount == null)
    return { total: local + foreign, hasUnknown }
  }, [filteredData, localCurrency])

  const localByCurrency = useMemo(() => {
    const map = new Map<string, { total: number; hasUnknown: boolean }>()
    for (const e of filteredData) {
      if (e.currency === localCurrency) continue
      if (!map.has(e.currency)) map.set(e.currency, { total: 0, hasUnknown: false })
      const entry = map.get(e.currency)!
      if (e.localCurrencyAmount != null) entry.total += e.localCurrencyAmount
      else entry.hasUnknown = true
    }
    return map
  }, [filteredData, localCurrency])

  const hasMultiCurrency = currencyEntries.length > 1

  return (
    <LinearGradient
      colors={['#111827', '#1f2937', '#000000']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      <View style={styles.flex}>
      <SectionList
        sections={sections}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <ExpenseItem
            item={item}
            localCurrency={localCurrency}
            onDelete={refetch}
            onEdit={() => setEditingExpense(item)}
          />
        )}
        renderSectionHeader={({ section: { title } }) =>
          title ? <Text style={styles.dayHeader}>{formatDayLabel(title)}</Text> : null
        }
        contentContainerStyle={styles.list}
        SectionSeparatorComponent={() => <View style={styles.sectionSeparator} />}
        ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
        ListHeaderComponent={
          <View>
            {/* Acciones */}
            <View style={styles.header}>
              <TouchableOpacity style={styles.headerBtn} onPress={() => setShowModal(true)}>
                <Text style={styles.headerBtnText}>+ Nuevo gasto</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerBtnSecondary} onPress={() => setShowImportModal(true)}>
                <Text style={styles.headerBtnSecondaryText}>📷 Importar foto</Text>
              </TouchableOpacity>
            </View>

            {/* Filtros de período */}
            <View style={styles.filterRow}>
              {(['today', 'week', 'month', 'custom'] as Period[]).map(p => (
                <TouchableOpacity
                  key={p}
                  style={[styles.filterBtn, period === p && styles.filterBtnActive]}
                  onPress={() => {
                    if (p === 'custom') {
                      setShowPeriodModal(true)
                    } else {
                      setPeriod(p)
                      setSelectedCategoryIds([])
                      setSelectedSuperCategoryIds([])
                      setSelectedOrphanCategoryIds([])
                    }
                  }}
                >
                  <Text style={[styles.filterText, period === p && styles.filterTextActive]}>
                    {p === 'today' ? 'Hoy' : p === 'week' ? 'Semana' : p === 'month' ? 'Mes' : 'Periodo'}
                  </Text>
                </TouchableOpacity>
              ))}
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
                <Text style={styles.emptyText}>Sin gastos en este período</Text>
              </View>
            )}

            {/* Tarjeta resumen */}
            {!error && filteredData.length > 0 && (
              <View style={styles.summaryCard}>
                <Text style={styles.summaryDate}>{startDate} — {endDate}</Text>
                {currencyEntries.length > 1 ? (
                  <View style={styles.summaryTotalsRow}>
                    {currencyEntries.map(([currency, total]) => (
                      <View key={currency}>
                        <Text style={styles.summaryAmount}>
                          {currencySymbol(currency)}{total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </Text>
                        <Text style={styles.summaryCurrencyLabel}>{currency}</Text>
                      </View>
                    ))}
                  </View>
                ) : currencyEntries.length === 1 ? (
                  <Text style={styles.summaryAmountLarge}>
                    {currencySymbol(currencyEntries[0][0])}{currencyEntries[0][1].toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </Text>
                ) : null}
                <Text style={styles.summaryPeriodLabel}>Total del período</Text>
                {hasMultiCurrency && (
                  <View style={styles.summaryBreakdown}>
                    {currencyEntries.map(([currency, total]) => {
                      const localEquiv = localByCurrency.get(currency)
                      return (
                        <View key={currency} style={styles.summaryRow}>
                          <Text style={styles.summaryRowLabel}>Total {currency}</Text>
                          <Text style={styles.summaryRowValue}>
                            {localEquiv ? `(${currencySymbol(localCurrency)}${localEquiv.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}${localEquiv.hasUnknown ? ' ~' : ''}) ` : ''}
                            {currencySymbol(currency)}{total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                          </Text>
                        </View>
                      )
                    })}
                    <View style={[styles.summaryRow, styles.summaryGrandTotalRow]}>
                      <Text style={styles.summaryGrandTotalLabel}>
                        Gran total ({localCurrency}){grandTotalLocal.hasUnknown ? ' ~' : ''}
                      </Text>
                      <Text style={styles.summaryGrandTotalValue}>
                        {currencySymbol(localCurrency)}{grandTotalLocal.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Chips categorías */}
            {!isLoading && !error && (categories.length > 0 || superCategories.length > 0) && (
              <View>
                {/* Checkbox row */}
                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => {
                    setUseSuperCategories(v => !v)
                    setSelectedCategoryIds([])
                    setSelectedSuperCategoryIds([])
                    setSelectedOrphanCategoryIds([])
                  }}
                  activeOpacity={0.7}
                >
                  <View style={[styles.checkbox, useSuperCategories && styles.checkboxChecked]}>
                    {useSuperCategories && <Text style={styles.checkboxTick}>✓</Text>}
                  </View>
                  <Text style={styles.checkboxLabel}>Mostrar super categorías</Text>
                </TouchableOpacity>

                {/* Chips categorías normales */}
                {!useSuperCategories && categories.length > 0 && (
                  <View style={styles.categoryRow}>
                    {categories.map(c => (
                      <TouchableOpacity
                        key={c.id}
                        style={[styles.categoryChip,
                          selectedCategoryIds.includes(c.id) && styles.categoryChipActive,
                          selectedCategoryIds.includes(c.id) && { backgroundColor: c.color + '33', borderColor: c.color }]}
                        onPress={() => setSelectedCategoryIds(ids => toggleId(ids, c.id))}
                      >
                        <View style={[styles.categoryChipDot, { backgroundColor: c.color }]} />
                        <Text style={[styles.categoryChipText, selectedCategoryIds.includes(c.id) && { color: c.color }]}>
                          {c.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Chips supercategorías + huérfanas */}
                {useSuperCategories && (superCategories.length > 0 || orphanCategories.length > 0) && (
                  <View style={styles.categoryRow}>
                    {/* Supercategorías */}
                    {superCategories.map(s => (
                      <TouchableOpacity
                        key={`sc-${s.id}`}
                        style={[styles.categoryChip,
                          selectedSuperCategoryIds.includes(s.id) && styles.categoryChipActive,
                          selectedSuperCategoryIds.includes(s.id) && { backgroundColor: s.color + '33', borderColor: s.color }]}
                        onPress={() => setSelectedSuperCategoryIds(ids => toggleId(ids, s.id))}
                      >
                        <View style={[styles.categoryChipDot, { backgroundColor: s.color }]} />
                        <Text style={[styles.categoryChipText, selectedSuperCategoryIds.includes(s.id) && { color: s.color }]}>
                          {s.name}
                        </Text>
                      </TouchableOpacity>
                    ))}

                    {/* Categorías huérfanas */}
                    {orphanCategories.map(c => (
                      <TouchableOpacity
                        key={`cat-${c.id}`}
                        style={[styles.categoryChip,
                          selectedOrphanCategoryIds.includes(c.id) && styles.categoryChipActive,
                          selectedOrphanCategoryIds.includes(c.id) && { backgroundColor: c.color + '33', borderColor: c.color }]}
                        onPress={() => setSelectedOrphanCategoryIds(ids => toggleId(ids, c.id))}
                      >
                        <View style={[styles.categoryChipDot, { backgroundColor: c.color }]} />
                        <Text style={[styles.categoryChipText, selectedOrphanCategoryIds.includes(c.id) && { color: c.color }]}>
                          {c.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Botones de sort */}
            <View style={styles.sortRow}>
              <TouchableOpacity
                style={[styles.sortBtn, sortBy === 'date' && styles.sortBtnActive]}
                onPress={() => handleSort('date')}
              >
                <Text style={[styles.sortText, sortBy === 'date' && styles.sortTextActive]}>
                  Fecha {sortBy === 'date' ? (sortDir === 'desc' ? '↓' : '↑') : '↕'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.sortBtn, sortBy === 'amount' && styles.sortBtnActive]}
                onPress={() => handleSort('amount')}
              >
                <Text style={[styles.sortText, sortBy === 'amount' && styles.sortTextActive]}>
                  Monto {sortBy === 'amount' ? (sortDir === 'desc' ? '↓' : '↑') : '↕'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        }
      />
      <CreateExpenseModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={refetch}
        localCurrency={localCurrency}
      />
      <ImportFromPhotoModal
        visible={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSuccess={refetch}
        localCurrency={localCurrency}
      />
      {editingExpense && (
        <EditExpenseModal
          visible={true}
          expense={editingExpense}
          localCurrency={localCurrency}
          onClose={() => setEditingExpense(null)}
          onSuccess={() => { setEditingExpense(null); refetch() }}
        />
      )}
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
  header: { flexDirection: 'row', gap: 8, paddingTop: 8, paddingBottom: 4 },
  headerBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#16a34a', alignItems: 'center' },
  headerBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  headerBtnSecondary: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#1f2937', borderWidth: 1, borderColor: '#374151', alignItems: 'center' },
  headerBtnSecondaryText: { color: '#9ca3af', fontWeight: '600', fontSize: 14 },
  filterRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    gap: 8,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#1f2937',
    alignItems: 'center',
  },
  filterBtnActive: {
    backgroundColor: '#16a34a',
  },
  filterText: {
    color: '#9ca3af',
    fontWeight: '500',
    fontSize: 14,
  },
  filterTextActive: {
    color: '#ffffff',
  },
  centeredHeader: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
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
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 4,
  },
  sectionSeparator: { height: 16 },
  itemSeparator: { height: 8 },
  summaryCard: {
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  summaryDate: { color: '#9ca3af', fontSize: 12, marginBottom: 4 },
  summaryAmount: { color: '#4ade80', fontSize: 28, fontWeight: '700' },
  summaryAmountLarge: { color: '#4ade80', fontSize: 36, fontWeight: '700', marginTop: 2 },
  summaryTotalsRow: { flexDirection: 'row', gap: 20, marginTop: 2 },
  summaryCurrencyLabel: { color: '#6b7280', fontSize: 11, marginTop: 2 },
  summaryPeriodLabel: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  summaryBreakdown: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#374151',
    gap: 4,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryRowLabel: { color: '#9ca3af', fontSize: 13 },
  summaryRowValue: { color: '#e5e7eb', fontSize: 13 },
  summaryGrandTotalRow: { paddingTop: 4 },
  summaryGrandTotalLabel: { color: '#d1d5db', fontSize: 13, fontWeight: '600' },
  summaryGrandTotalValue: { color: '#4ade80', fontSize: 13, fontWeight: '600' },
  card: {
    backgroundColor: '#1f2937',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#374151',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  leftCol: {
    flex: 1,
    gap: 4,
  },
  rightCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  description: {
    color: '#f9fafb',
    fontSize: 15,
    fontWeight: '500',
  },
  detail: {
    color: '#9ca3af',
    fontSize: 13,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  badgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
    flexShrink: 0,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '500',
  },
  amount: {
    color: '#4ade80',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'right',
  },
  conversion: {
    color: '#6b7280',
    fontSize: 11,
    fontWeight: '400',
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
  sortRow: {
    flexDirection: 'row',
    paddingBottom: 8,
    gap: 8,
  },
  sortBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
  },
  sortBtnActive: {
    borderColor: '#16a34a',
  },
  sortText: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '500',
  },
  sortTextActive: {
    color: '#4ade80',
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
  deleteArea: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    marginBottom: 4,
  },
  cancelBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#374151',
  },
  cancelBtnText: { color: '#9ca3af', fontSize: 12 },
  confirmBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#dc2626',
  },
  confirmBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
})
