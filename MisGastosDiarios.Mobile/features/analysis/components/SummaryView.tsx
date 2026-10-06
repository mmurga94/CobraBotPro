import React, { useCallback, useMemo, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Text as SvgText, TSpan } from 'react-native-svg'
import { Calendar } from 'react-native-calendars'
import { GradientIcon } from '@/components/GradientIcon'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { PeriodNavigator } from '@/features/expenses/components/PeriodNavigator'
import { PAYMENT_METHOD_ICONS } from '@/features/expenses/constants/paymentMethods'
import { ExpenseSuperCategory } from '@/features/expenses/api/expenseSuperCategoriesApi'
import { useExpenses } from '@/features/expenses/hooks/useExpenses'
import { useExpenseSuperCategories } from '@/features/expenses/hooks/useExpenseSuperCategories'
import { Expense } from '@/features/expenses/types'
import { Period, getDateRange, toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { formatMoney } from '@/features/goals/utils'
import { cardStyles, GlassCard, HighlightCard, Separator } from './AnalysisCards'
import { ChipGroup } from './Choices'
import { DeltaBadge } from './DeltaBadge'
import { DonutChart } from './DonutChart'
import { InsightsCarousel } from './InsightsCarousel'
import {
  AnalysisExpense, NO_CATEGORY_COLOR, NO_CATEGORY_NAME, addMonths, average, buildInsights, capitalize, categoryKey,
  change, comparisonRanges, daysInMonth, inRange, monthName, monthRange, monthShort, monthlyTotals, projectMonthEnd,
  sum, totalsByKey,
} from '../utils/analytics'
import { money } from '../utils/format'

function buildMarkedDates(start: string, end: string): Record<string, object> {
  if (!start) return {}
  if (!end) return { [start]: { startingDay: true, endingDay: true, color: '#0A84FF', textColor: '#fff' } }
  const marks: Record<string, object> = {}
  const cur = new Date(start + 'T00:00:00')
  const last = new Date(end + 'T00:00:00')
  while (cur <= last) {
    const iso = toLocalIsoDate(cur)
    marks[iso] = { startingDay: iso === start, endingDay: iso === end, color: '#0A84FF', textColor: '#fff' }
    cur.setDate(cur.getDate() + 1)
  }
  return marks
}

type LocalAmounts = Record<string, { total: number; hasUnknown: boolean }>

type GroupBy = 'category' | 'paymentMethod'

// Por medio de pago todas las barras van de un mismo color: son nombres sin orden y la barra ya dice
// cuánto. Un color por medio no agrega nada, y con más de tres se confunden entre sí.
const PAYMENT_METHOD_COLOR = '#a78bfa'

/** Fila del reparto: una categoría, una super categoría (con sus categorías) o un medio de pago. */
type Row = {
  /** 'cat:<id>', 'none', 'super:<id>' o 'pm:<id>'. */
  key: string
  name: string
  color: string
  icon?: string
  totalByCurrency: Record<string, number>
  localAmounts: LocalAmounts
  localTotal: number
  isSuperCategory: boolean
  children?: Row[]
}

function newRow(key: string, name: string, color: string, icon: string | undefined, isSuperCategory = false): Row {
  return { key, name, color, icon, totalByCurrency: {}, localAmounts: {}, localTotal: 0, isSuperCategory }
}

function addExpense(row: Row, e: Expense, localCurrency: string) {
  row.totalByCurrency[e.currency] = (row.totalByCurrency[e.currency] ?? 0) + e.amount
  if (e.currency === localCurrency) return
  if (!row.localAmounts[e.currency]) row.localAmounts[e.currency] = { total: 0, hasUnknown: false }
  if (e.localCurrencyAmount != null) row.localAmounts[e.currency].total += e.localCurrencyAmount
  else row.localAmounts[e.currency].hasUnknown = true
}

function finish(rows: Row[], localCurrency: string): Row[] {
  for (const row of rows) {
    row.localTotal = (row.totalByCurrency[localCurrency] ?? 0) + Object.values(row.localAmounts).reduce((s, la) => s + la.total, 0)
    if (row.children) row.children = finish(row.children, localCurrency)
  }
  return rows.sort((a, b) => b.localTotal - a.localTotal)
}

function categoryRows(data: Expense[], superCategories: ExpenseSuperCategory[], useSuperCategories: boolean, localCurrency: string): Row[] {
  const superOf = new Map<number, ExpenseSuperCategory>()
  if (useSuperCategories) for (const sc of superCategories) for (const c of sc.categories) superOf.set(c.id, sc)

  const rows = new Map<string, Row>()
  const children = new Map<string, Map<string, Row>>()
  for (const e of data) {
    const catKey = e.categoryId != null ? `cat:${e.categoryId}` : 'none'
    const sc = e.categoryId != null ? superOf.get(e.categoryId) : undefined
    const key = sc ? `super:${sc.id}` : catKey
    let row = rows.get(key)
    if (!row) {
      row = sc
        ? newRow(key, sc.name, sc.color, sc.icon, true)
        : newRow(key, e.categoryName ?? NO_CATEGORY_NAME, e.categoryColor ?? NO_CATEGORY_COLOR, e.categoryIcon)
      rows.set(key, row)
    }
    addExpense(row, e, localCurrency)
    if (!sc) continue

    let childRows = children.get(key)
    if (!childRows) children.set(key, (childRows = new Map()))
    let child = childRows.get(catKey)
    if (!child) childRows.set(catKey, (child = newRow(catKey, e.categoryName ?? NO_CATEGORY_NAME, e.categoryColor ?? NO_CATEGORY_COLOR, e.categoryIcon)))
    addExpense(child, e, localCurrency)
  }
  for (const [key, childRows] of children) rows.get(key)!.children = Array.from(childRows.values())
  return finish(Array.from(rows.values()), localCurrency)
}

function paymentMethodRows(data: Expense[], localCurrency: string): Row[] {
  const rows = new Map<string, Row>()
  for (const e of data) {
    const key = `pm:${e.paymentMethodId ?? 0}`
    let row = rows.get(key)
    if (!row) {
      row = newRow(
        key,
        e.paymentMethodName ?? 'Sin medio de pago',
        e.paymentMethodId ? PAYMENT_METHOD_COLOR : NO_CATEGORY_COLOR,
        e.paymentMethodType ? PAYMENT_METHOD_ICONS[e.paymentMethodType] : 'help-circle-outline',
      )
      rows.set(key, row)
    }
    addExpense(row, e, localCurrency)
  }
  return finish(Array.from(rows.values()), localCurrency)
}

function AmountLines({ row, localCurrency }: { row: Row; localCurrency: string }) {
  const currencies = Object.keys(row.totalByCurrency)
  return (
    <View style={styles.amounts}>
      {currencies.map(currency => {
        const la = currency !== localCurrency ? row.localAmounts[currency] : undefined
        return (
          <View key={currency} style={styles.amountLine}>
            {la && la.total > 0 && (
              <Text style={styles.conversion}>
                ({la.hasUnknown ? '~' : ''}{currencySymbol(localCurrency)}{formatMoney(la.total)}){' '}
              </Text>
            )}
            <Text style={cardStyles.amount}>{currencySymbol(currency)}{formatMoney(row.totalByCurrency[currency])}</Text>
            {currencies.length > 1 && <Text style={styles.currencyLabel}> {currency}</Text>}
          </View>
        )
      })}
    </View>
  )
}

type Props = {
  localCurrency: string
  today: string
  /** Historia de 13 meses para comparar contra el período anterior y armar los insights. */
  history: { items: AnalysisExpense[]; from: string; loaded: boolean }
  onOpenCategory: (key: string) => void
  onOpenHabits: () => void
}

/** Resumen de un período: total y cómo viene contra el anterior, insights del mes y reparto por categoría o medio de pago. */
export function SummaryView({ localCurrency, today, history, onOpenCategory, onOpenHabits }: Props) {
  const [period, setPeriod] = useState<Period>('month')
  const [periodOffset, setPeriodOffset] = useState(0)
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [showPeriodModal, setShowPeriodModal] = useState(false)
  const [rangeStart, setRangeStart] = useState('')
  const [rangeEnd, setRangeEnd] = useState('')
  const [useSuperCategories, setUseSuperCategories] = useState(true)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [groupBy, setGroupBy] = useState<GroupBy>('category')
  const [showBreakdown, setShowBreakdown] = useState(false)

  const { superCategories, refetch: refetchSuperCategories } = useExpenseSuperCategories()

  const [startDate, endDate] = useMemo(() => {
    if (period === 'custom' && customStart && customEnd) return [customStart, customEnd]
    return getDateRange(period, periodOffset)
  }, [period, periodOffset, customStart, customEnd])

  const { data, isLoading, error, refetch } = useExpenses(startDate, endDate)

  useFocusEffect(
    useCallback(() => {
      refetch()
      refetchSuperCategories()
    }, [refetch, refetchSuperCategories])
  )

  const rows = useMemo(
    () => groupBy === 'category'
      ? categoryRows(data, superCategories, useSuperCategories, localCurrency)
      : paymentMethodRows(data, localCurrency),
    [data, superCategories, useSuperCategories, groupBy, localCurrency],
  )
  const grandTotal = useMemo(() => rows.reduce((s, r) => s + r.localTotal, 0), [rows])

  const currencyTotals = useMemo(() =>
    data.reduce<Record<string, number>>((acc, e) => {
      acc[e.currency] = (acc[e.currency] ?? 0) + e.amount
      return acc
    }, {}),
  [data])
  const currencyEntries = Object.entries(currencyTotals)
  const hasMultiCurrency = currencyEntries.length > 1

  const grandTotalLocal = useMemo(() => {
    const local = data.filter(e => e.currency === localCurrency).reduce((s, e) => s + e.amount, 0)
    const foreign = data.filter(e => e.currency !== localCurrency).reduce((s, e) => s + (e.localCurrencyAmount ?? 0), 0)
    const hasUnknown = data.some(e => e.currency !== localCurrency && e.localCurrencyAmount == null)
    return { total: local + foreign, hasUnknown }
  }, [data, localCurrency])

  // Contra el período anterior, con la historia (que llega hasta 12 meses atrás).
  const comparison = useMemo(() => {
    if (!history.loaded) return null
    const ranges = comparisonRanges(period, startDate, endDate, today)
    if (!ranges || ranges.previous[0] < history.from) return null

    const superOf = new Map<number, number>()
    if (useSuperCategories) for (const sc of superCategories) for (const c of sc.categories) superOf.set(c.id, sc.id)
    const rowKey = (e: AnalysisExpense) =>
      e.categoryId != null && superOf.has(e.categoryId) ? `super:${superOf.get(e.categoryId)}` : categoryKey(e)
    const [cFrom, cTo] = ranges.current
    const [pFrom, pTo] = ranges.previous
    return {
      ranges,
      current: sum(inRange(history.items, cFrom, cTo)),
      previous: sum(inRange(history.items, pFrom, pTo)),
      currentByRow: totalsByKey(history.items, cFrom, cTo, rowKey),
      previousByRow: totalsByKey(history.items, pFrom, pTo, rowKey),
      currentByCategory: totalsByKey(history.items, cFrom, cTo, categoryKey),
      previousByCategory: totalsByKey(history.items, pFrom, pTo, categoryKey),
    }
  }, [history, period, startDate, endDate, today, superCategories, useSuperCategories])

  const viewedMonth = startDate.slice(0, 7)
  const previousMonth = addMonths(viewedMonth, -1)
  const isMonth = period === 'month'
  const partial = comparison?.ranges.partial ?? false
  const day = Number(today.slice(8, 10))

  const compareLabel = !comparison ? '' : isMonth
    ? `vs ${monthShort(previousMonth)}${partial ? ` al día ${day}` : ''}`
    : partial ? 'vs semana pasada' : 'vs semana anterior'

  const projection = useMemo(
    () => (isMonth && partial && history.loaded ? projectMonthEnd(history.items, today) : null),
    [isMonth, partial, history, today],
  )

  // Promedio de los meses con gastos de los 6 que terminan en el mes mirado (si están en la historia).
  const monthlyAverage = useMemo(() => {
    if (!isMonth || partial || !history.loaded) return null
    const months = monthRange(viewedMonth, 6).filter(m => m >= history.from.slice(0, 7))
    const totals = monthlyTotals(history.items, months).filter(t => t > 0)
    return totals.length >= 2 ? average(totals) : null
  }, [isMonth, partial, history, viewedMonth])

  const insights = useMemo(
    () => (isMonth && periodOffset === 0 && history.loaded
      ? buildInsights({ items: history.items, today, money: n => money(n, localCurrency) })
      : []),
    [isMonth, periodOffset, history, today, localCurrency],
  )

  function rowDelta(key: string, child = false) {
    if (!comparison) return null
    const current = (child ? comparison.currentByCategory : comparison.currentByRow).get(key) ?? 0
    const previous = (child ? comparison.previousByCategory : comparison.previousByRow).get(key) ?? 0
    if (previous > 0) return { change: change(current, previous), isNew: false }
    return current > 0 ? { change: null, isNew: true } : null
  }

  function toggleExpanded(key: string) {
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const hasData = !isLoading && !error && data.length > 0
  const symbol = currencySymbol(localCurrency)

  return (
    <View style={styles.container}>
      <ChipGroup
        stretch
        options={[
          { value: 'today', label: 'Hoy' },
          { value: 'week', label: 'Semana' },
          { value: 'month', label: 'Mes' },
          { value: 'custom', label: 'Periodo' },
        ]}
        value={period}
        onChange={p => {
          if (p === 'custom') setShowPeriodModal(true)
          else {
            setPeriod(p)
            setPeriodOffset(0)
          }
        }}
      />

      <PeriodNavigator period={period} offset={periodOffset} onChange={setPeriodOffset} style={styles.navigator} />

      {isLoading && (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#a78bfa" />
        </View>
      )}

      {!isLoading && error && (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {!isLoading && !error && data.length === 0 && (
        <View style={styles.centered}>
          <Ionicons name="bar-chart-outline" size={48} color="#374151" />
          <Text style={styles.emptyText}>Sin gastos en este período</Text>
        </View>
      )}

      {hasData && (
        <>
          <HighlightCard>
            <View style={styles.totalHeader}>
              <Text style={cardStyles.label}>
                {isMonth && partial ? `Total de gastos · día ${day} de ${daysInMonth(viewedMonth)}` : 'Total de gastos'}
              </Text>
              {comparison && (
                <DeltaBadge
                  size="md"
                  change={change(comparison.current, comparison.previous)}
                  isNew={comparison.previous === 0 && comparison.current > 0}
                  suffix={isMonth ? `vs ${monthShort(previousMonth)}` : partial ? 'vs sem. pasada' : 'vs sem. anterior'}
                />
              )}
            </View>
            <View style={styles.totalAmountWrap}>
              <Svg width="100%" height="100%">
                <Defs>
                  <SvgLinearGradient id="analysisTotalGrad" x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor="#60a5fa" />
                    <Stop offset="0.6" stopColor="#a78bfa" />
                    <Stop offset="1" stopColor="#a78bfa" />
                  </SvgLinearGradient>
                </Defs>
                <SvgText fontSize="32" fontWeight="700" x="0" y="34">
                  <TSpan fill="#60a5fa">{symbol}</TSpan>
                  <TSpan fill="url(#analysisTotalGrad)">{formatMoney(grandTotalLocal.total)}{grandTotalLocal.hasUnknown ? ' ~' : ''}</TSpan>
                </SvgText>
              </Svg>
            </View>

            {comparison && (isMonth || period === 'week') && (
              <>
                <Separator />
                <View style={styles.statsRow}>
                  {isMonth && partial && projection != null && (
                    <View style={styles.stat}>
                      <Text style={cardStyles.smallLabel}>Proyección al cierre</Text>
                      <Text style={cardStyles.statValue}>~{money(projection, localCurrency)}</Text>
                    </View>
                  )}
                  <View style={styles.stat}>
                    <Text style={cardStyles.smallLabel}>
                      {isMonth
                        ? `${capitalize(monthName(previousMonth))}${partial ? ' a esta altura' : ''}`
                        : partial ? 'Semana pasada a esta altura' : 'Semana anterior'}
                    </Text>
                    <Text style={cardStyles.statValue}>{money(comparison.previous, localCurrency)}</Text>
                  </View>
                  {monthlyAverage != null && (
                    <View style={styles.stat}>
                      <Text style={cardStyles.smallLabel}>Promedio mensual</Text>
                      <Text style={cardStyles.statValue}>{money(monthlyAverage, localCurrency)}</Text>
                    </View>
                  )}
                </View>
                {isMonth && partial && projection != null && day < daysInMonth(viewedMonth) && (
                  <Text style={[cardStyles.note, styles.cardNote]}>
                    La proyección suma lo que llevas y lo que sueles gastar del {day + 1} al {daysInMonth(viewedMonth)}.
                  </Text>
                )}
              </>
            )}

            {hasMultiCurrency && (
              <>
                <Separator />
                <TouchableOpacity style={styles.breakdownToggle} onPress={() => setShowBreakdown(v => !v)} activeOpacity={0.7}>
                  <Text style={styles.breakdownToggleText}>Desglose por moneda</Text>
                  <Ionicons name={showBreakdown ? 'chevron-up' : 'chevron-down'} size={14} color="#9ca3af" />
                </TouchableOpacity>
                {showBreakdown && (
                  <View style={styles.breakdown}>
                    {currencyEntries.map(([currency, total]) => (
                      <View key={currency} style={styles.breakdownRow}>
                        <Text style={styles.breakdownLabel}>Total {currency}</Text>
                        <Text style={styles.breakdownValue}>{currencySymbol(currency)}{formatMoney(total)}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}
          </HighlightCard>

          {insights.length > 0 && (
            <>
              <View style={styles.insightsHeader}>
                <GradientIcon name="sparkles-outline" size={16} />
                <Text style={styles.insightsTitle}>Lo que notamos</Text>
              </View>
              <InsightsCarousel insights={insights} onOpenCategory={onOpenCategory} onOpenHabits={onOpenHabits} />
            </>
          )}

          <View style={styles.groupRow}>
            <ChipGroup
              options={[
                { value: 'category', label: 'Por categoría' },
                { value: 'paymentMethod', label: 'Por medio de pago' },
              ]}
              value={groupBy}
              onChange={setGroupBy}
            />
          </View>

          {groupBy === 'category' && grandTotal > 0 && (
            <DonutChart
              slices={rows.map(r => ({ name: r.name, color: r.color, value: r.localTotal }))}
              centerTop={`${symbol}${Math.round(grandTotal).toLocaleString('es-MX')}`}
              centerBottom={`${rows.length} ${rows.length === 1 ? 'grupo' : useSuperCategories ? 'grupos' : 'categorías'}`}
            />
          )}

          {groupBy === 'category' && superCategories.length > 0 && (
            <TouchableOpacity style={styles.checkboxRow} onPress={() => setUseSuperCategories(v => !v)} activeOpacity={0.7}>
              <View style={[styles.checkbox, useSuperCategories && styles.checkboxChecked]}>
                {useSuperCategories && <Ionicons name="checkmark" size={12} color="#ffffff" />}
              </View>
              <Text style={styles.checkboxLabel}>Mostrar super categorías</Text>
            </TouchableOpacity>
          )}

          <GlassCard>
            {rows.map((row, i) => {
              const pct = grandTotal > 0 ? (row.localTotal / grandTotal) * 100 : 0
              const isExpanded = expanded.has(row.key)
              const delta = groupBy === 'category' ? rowDelta(row.key) : null
              const opensDetail = groupBy === 'category' && !row.isSuperCategory
              return (
                <View key={row.key} style={i > 0 && cardStyles.rowBorder}>
                  <TouchableOpacity
                    style={styles.catRow}
                    activeOpacity={row.isSuperCategory || opensDetail ? 0.7 : 1}
                    disabled={!row.isSuperCategory && !opensDetail}
                    onPress={() => row.isSuperCategory ? toggleExpanded(row.key) : onOpenCategory(row.key)}
                  >
                    <View style={styles.catTop}>
                      {row.isSuperCategory && (
                        <Ionicons name={isExpanded ? 'chevron-down' : 'chevron-forward'} size={14} color={row.color} />
                      )}
                      <CategoryIcon icon={row.icon} color={row.color} size={34} />
                      <View style={styles.catMiddle}>
                        <Text style={cardStyles.name} numberOfLines={1}>{row.name}</Text>
                        {delta && (
                          <View style={styles.deltaRow}>
                            <DeltaBadge change={delta.change} isNew={delta.isNew} />
                            <Text style={styles.deltaLabel} numberOfLines={1}>
                              {delta.isNew ? `sin gastos ${compareLabel.replace(/^vs /, 'en ')}` : compareLabel}
                            </Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.catRight}>
                        <AmountLines row={row} localCurrency={localCurrency} />
                        <Text style={styles.pct}>{pct.toFixed(1)}%</Text>
                      </View>
                      {opensDetail && <GradientIcon name="chevron-forward" size={14} />}
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: row.color }]} />
                    </View>
                  </TouchableOpacity>

                  {row.isSuperCategory && isExpanded && (
                    <View style={styles.children}>
                      {row.children?.map(child => {
                        const childPct = grandTotal > 0 ? (child.localTotal / grandTotal) * 100 : 0
                        const childDelta = rowDelta(child.key, true)
                        return (
                          <TouchableOpacity key={child.key} style={styles.childRow} onPress={() => onOpenCategory(child.key)} activeOpacity={0.7}>
                            <View style={styles.catTop}>
                              <CategoryIcon icon={child.icon} color={child.color} size={24} />
                              <View style={styles.catMiddle}>
                                <Text style={styles.childName} numberOfLines={1}>{child.name}</Text>
                                {childDelta && <DeltaBadge change={childDelta.change} isNew={childDelta.isNew} />}
                              </View>
                              <View style={styles.catRight}>
                                <AmountLines row={child} localCurrency={localCurrency} />
                                <Text style={styles.pct}>{childPct.toFixed(1)}%</Text>
                              </View>
                              <GradientIcon name="chevron-forward" size={12} />
                            </View>
                          </TouchableOpacity>
                        )
                      })}
                      <TouchableOpacity style={styles.superTrend} onPress={() => onOpenCategory(row.key)} activeOpacity={0.7}>
                        <Ionicons name="stats-chart-outline" size={13} color="#c4b5fd" />
                        <Text style={styles.superTrendText}>Ver tendencia de {row.name}</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )
            })}
          </GlassCard>
        </>
      )}

      <Modal visible={showPeriodModal} animationType="slide" transparent onRequestClose={() => setShowPeriodModal(false)}>
        <View style={styles.periodOverlay}>
          <View style={styles.periodSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.periodTitle}>Seleccionar periodo</Text>
            <Text style={styles.periodHint}>
              {!rangeStart ? 'Toca el día de inicio' : !rangeEnd ? 'Toca el día de fin' : `${rangeStart}  →  ${rangeEnd}`}
            </Text>
            <Calendar
              markingType="period"
              markedDates={buildMarkedDates(rangeStart, rangeEnd)}
              onDayPress={(d: { dateString: string }) => {
                if (!rangeStart || (rangeStart && rangeEnd)) { setRangeStart(d.dateString); setRangeEnd('') }
                else if (d.dateString < rangeStart) { setRangeEnd(rangeStart); setRangeStart(d.dateString) }
                else setRangeEnd(d.dateString)
              }}
              theme={{
                backgroundColor: '#0d1528', calendarBackground: '#0d1528',
                dayTextColor: '#f9fafb', monthTextColor: '#ffffff',
                arrowColor: '#a78bfa', todayTextColor: '#a78bfa',
                textDisabledColor: '#4b5563', selectedDayBackgroundColor: '#0A84FF',
              }}
            />
            <View style={styles.periodActions}>
              <TouchableOpacity style={styles.periodCancelBtn} onPress={() => { setRangeStart(''); setRangeEnd(''); setShowPeriodModal(false) }}>
                <Text style={styles.periodCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.periodApplyBtn, (!rangeStart || !rangeEnd) && styles.periodApplyBtnDisabled]}
                disabled={!rangeStart || !rangeEnd}
                onPress={() => { setCustomStart(rangeStart); setCustomEnd(rangeEnd); setPeriod('custom'); setShowPeriodModal(false) }}
              >
                <Text style={styles.periodApplyText}>Aplicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  navigator: { borderColor: 'rgba(255,255,255,0.10)', borderRadius: 12, marginBottom: 0 },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 64, gap: 12 },
  errorText: { color: '#f87171', fontSize: 14, textAlign: 'center' },
  emptyText: { color: '#6b7280', fontSize: 14 },
  totalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  totalAmountWrap: { height: 44, marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, gap: 2 },
  cardNote: { marginTop: 10 },
  breakdownToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '50%' },
  breakdownToggleText: { color: '#9ca3af', fontSize: 11, fontWeight: '500' },
  breakdown: { marginTop: 8, gap: 4 },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between' },
  breakdownLabel: { color: '#dbeafe', fontSize: 13 },
  breakdownValue: { color: '#ffffff', fontSize: 13 },
  insightsHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, paddingHorizontal: 2 },
  insightsTitle: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  groupRow: { marginTop: 6 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  checkbox: {
    width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#7c3aed', borderColor: '#a78bfa' },
  checkboxLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '500' },
  catRow: { paddingVertical: 12, paddingHorizontal: 12, gap: 8 },
  catTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catMiddle: { flex: 1, minWidth: 0, gap: 3 },
  deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  deltaLabel: { color: '#6b7280', fontSize: 11, flexShrink: 1 },
  catRight: { alignItems: 'flex-end', gap: 3, flexShrink: 0 },
  pct: { color: '#6b7280', fontSize: 11 },
  amounts: { alignItems: 'flex-end' },
  amountLine: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'flex-end' },
  conversion: { color: '#6b7280', fontSize: 11 },
  currencyLabel: { color: '#6b7280', fontSize: 11 },
  progressTrack: { height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  progressFill: { height: 3, borderRadius: 2 },
  children: { paddingLeft: 26, paddingRight: 12, paddingBottom: 10, gap: 2 },
  childRow: { paddingVertical: 8 },
  childName: { color: '#9ca3af', fontSize: 13, fontWeight: '500' },
  superTrend: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 },
  superTrendText: { color: '#c4b5fd', fontSize: 12, fontWeight: '600' },
  periodOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  periodSheet: { backgroundColor: '#0d1528', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingTop: 8, paddingBottom: 40 },
  sheetHandle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#4b5563', marginBottom: 12 },
  periodTitle: { color: '#ffffff', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  periodHint: { color: '#9ca3af', fontSize: 13, marginBottom: 12, textAlign: 'center' },
  periodActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  periodCancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#1f2937', alignItems: 'center' },
  periodCancelText: { color: '#d1d5db', fontWeight: '600' },
  periodApplyBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#0A84FF', alignItems: 'center' },
  periodApplyBtnDisabled: { backgroundColor: '#374151' },
  periodApplyText: { color: '#ffffff', fontWeight: '600' },
})
