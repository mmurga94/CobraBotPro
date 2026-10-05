import React, { useState, useMemo, useCallback } from 'react'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg'
import { Calendar } from 'react-native-calendars'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { GradientIcon } from '@/components/GradientIcon'
import { useExpenses } from '@/features/expenses/hooks/useExpenses'
import { useExpenseCategories } from '@/features/expenses/hooks/useExpenseCategories'
import { useExpenseSuperCategories } from '@/features/expenses/hooks/useExpenseSuperCategories'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'
import { PeriodNavigator } from '@/features/expenses/components/PeriodNavigator'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { PAYMENT_METHOD_ICONS } from '@/features/expenses/constants/paymentMethods'
import { Period, getDateRange, toLocalIsoDate } from '@/features/expenses/utils/periodRange'

function buildMarkedDates(start: string, end: string): Record<string, object> {
  if (!start) return {}
  if (!end) return { [start]: { startingDay: true, endingDay: true, color: '#16a34a', textColor: '#fff' } }
  const marks: Record<string, object> = {}
  const cur = new Date(start + 'T00:00:00')
  const last = new Date(end + 'T00:00:00')
  while (cur <= last) {
    const iso = toLocalIsoDate(cur)
    marks[iso] = { startingDay: iso === start, endingDay: iso === end, color: '#16a34a', textColor: '#fff' }
    cur.setDate(cur.getDate() + 1)
  }
  return marks
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', MXN: 'MX$', PEN: 'S/', COP: '$', ARS: '$', BRL: 'R$',
  CLP: '$', BOB: 'Bs.', UYU: '$U', PYG: '₲', GTQ: 'Q', HNL: 'L',
  NIO: 'C$', CRC: '₡', DOP: 'RD$', EUR: '€', GBP: '£',
}
function currencySymbol(code: string) { return CURRENCY_SYMBOLS[code] ?? code }
function fmt(n: number) { return n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }

type LocalAmounts = Record<string, { total: number; hasUnknown: boolean }>

type GroupBy = 'category' | 'paymentMethod'

// Por medio de pago todas las barras van de un mismo color: son nombres sin orden y la barra ya dice
// cuánto. Un color por medio no agrega nada, y con más de tres se confunden entre sí.
const PAYMENT_METHOD_COLOR = '#a78bfa'
const NO_PAYMENT_METHOD_COLOR = '#6b7280'

type CatTotal = {
  name: string
  color: string
  icon?: string
  totalByCurrency: Record<string, number>
  localAmounts: LocalAmounts
  localTotal: number
  isSuperCategory: boolean
  children?: ChildTotal[]
}

type ChildTotal = {
  name: string
  color: string
  icon?: string
  totalByCurrency: Record<string, number>
  localAmounts: LocalAmounts
  localTotal: number
}

function calcLocalTotal(totalByCurrency: Record<string, number>, localAmounts: LocalAmounts, localCurrency: string): number {
  return (totalByCurrency[localCurrency] ?? 0) + Object.values(localAmounts).reduce((s, la) => s + la.total, 0)
}

function accumulateLocalAmounts(localAmounts: LocalAmounts, currency: string, localCurrencyAmount: number | undefined | null) {
  if (!localAmounts[currency]) localAmounts[currency] = { total: 0, hasUnknown: false }
  if (localCurrencyAmount != null) localAmounts[currency].total += localCurrencyAmount
  else localAmounts[currency].hasUnknown = true
}

function AmountLines({ totalByCurrency, localAmounts, localCurrency, style }: {
  totalByCurrency: Record<string, number>
  localAmounts: LocalAmounts
  localCurrency: string
  style?: object
}) {
  return (
    <View style={style}>
      {Object.entries(totalByCurrency).map(([currency, amount]) => {
        const la = currency !== localCurrency ? localAmounts[currency] : undefined
        return (
          <View key={currency} style={styles.amountLine}>
            {la && la.total > 0 && (
              <Text style={styles.conversion}>
                ({la.hasUnknown ? '~' : ''}{currencySymbol(localCurrency)}{fmt(la.total)}){' '}
              </Text>
            )}
            <Text style={styles.amountText}>
              {currencySymbol(currency)}{fmt(amount)}
            </Text>
            {Object.keys(totalByCurrency).length > 1 && (
              <Text style={styles.currencyLabel}> {currency}</Text>
            )}
          </View>
        )
      })}
    </View>
  )
}

function DonutChart({ data, grandTotal, localCurrency }: {
  data: CatTotal[]
  grandTotal: number
  localCurrency: string
}) {
  const SIZE = 340, RADIUS = 90, STROKE = 36
  const CX = SIZE / 2, CY = SIZE / 2
  const CIRC = 2 * Math.PI * RADIUS
  const OUTER = RADIUS + STROKE / 2
  const GAP = 2

  let rotDeg = -90
  let rotRad = -Math.PI / 2

  const segments = data.filter(c => c.localTotal > 0).map(cat => {
    const pct = cat.localTotal / grandTotal
    const sweepRad = pct * 2 * Math.PI
    const midRad = rotRad + sweepRad / 2
    const dash = Math.max(0, pct * CIRC - GAP)
    const gap = CIRC - dash
    const rot = rotDeg
    rotDeg += pct * 360
    rotRad += sweepRad

    const r1 = OUTER + 4
    const r2 = OUTER + 18
    const lx1 = CX + r1 * Math.cos(midRad)
    const ly1 = CY + r1 * Math.sin(midRad)
    const lx2 = CX + r2 * Math.cos(midRad)
    const ly2 = CY + r2 * Math.sin(midRad)
    const dir = Math.cos(midRad) >= 0 ? 1 : -1
    const lx3 = lx2 + dir * 16
    const anchor: 'start' | 'end' = dir > 0 ? 'start' : 'end'
    const label = cat.name.length > 13 ? cat.name.slice(0, 12) + '…' : cat.name

    return { name: cat.name, color: cat.color, dash, gap, rot, lx1, ly1, lx2, ly2, lx3, dir, anchor, label }
  })

  return (
    <View style={{ alignItems: 'center', marginBottom: 16 }}>
      <Svg width={SIZE} height={SIZE}>
        <Circle cx={CX} cy={CY} r={RADIUS} strokeWidth={STROKE} stroke="#374151" fill="none" />
        {segments.map((s, i) => (
          <Circle
            key={`${s.name}-${i}`}
            cx={CX} cy={CY} r={RADIUS}
            strokeWidth={STROKE}
            stroke={s.color}
            fill="none"
            strokeDasharray={`${s.dash} ${s.gap}`}
            transform={`rotate(${s.rot}, ${CX}, ${CY})`}
            strokeLinecap="butt"
          />
        ))}
        {segments.map((s, i) => (
          <React.Fragment key={`${s.name}-${i}-lbl`}>
            <Line x1={s.lx1} y1={s.ly1} x2={s.lx2} y2={s.ly2} stroke={s.color} strokeWidth={1.5} />
            <Line x1={s.lx2} y1={s.ly2} x2={s.lx3} y2={s.ly2} stroke={s.color} strokeWidth={1.5} />
            <SvgText
              x={s.lx3 + s.dir * 3}
              y={s.ly2 + 4}
              textAnchor={s.anchor}
              fill="#e5e7eb"
              fontSize={10}
            >
              {s.label}
            </SvgText>
          </React.Fragment>
        ))}
        <SvgText x={CX} y={CY + 8} textAnchor="middle" fill="#4ade80" fontSize={20} fontWeight="700">
          {`${currencySymbol(localCurrency)}${fmt(grandTotal)}`}
        </SvgText>
      </Svg>
    </View>
  )
}

export default function AnalyzeScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const [period, setPeriod] = useState<Period>('month')
  const [periodOffset, setPeriodOffset] = useState(0)
  const [useSuperCategories, setUseSuperCategories] = useState(true)
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [showPeriodModal, setShowPeriodModal] = useState(false)
  const [rangeStart, setRangeStart] = useState('')
  const [rangeEnd, setRangeEnd] = useState('')
  const [expandedSuperCats, setExpandedSuperCats] = useState<Set<string>>(new Set())
  const [showSummary, setShowSummary] = useState(false)
  const [groupBy, setGroupBy] = useState<GroupBy>('category')

  const { localCurrency } = useUserSettings()
  const { superCategories, refetch: refetchSuperCategories } = useExpenseSuperCategories()
  const { categories, refetch: refetchCategories } = useExpenseCategories()

  const [startDate, endDate] = useMemo(() => {
    if (period === 'custom' && customStart && customEnd) return [customStart, customEnd]
    return getDateRange(period, periodOffset)
  }, [period, periodOffset, customStart, customEnd])

  const { data, isLoading, error, refetch: refetchExpenses } = useExpenses(startDate, endDate)

  useFocusEffect(
    useCallback(() => {
      refetchSuperCategories()
      refetchCategories()
      refetchExpenses()
    }, [refetchSuperCategories, refetchCategories, refetchExpenses])
  )

  const displayTotals = useMemo((): CatTotal[] => {
    if (!data.length) return []

    const catToSuperCat = new Map<number, { name: string; color: string; icon: string }>()
    for (const sc of superCategories) {
      for (const cat of sc.categories) {
        catToSuperCat.set(cat.id, { name: sc.name, color: sc.color, icon: sc.icon })
      }
    }

    if (!useSuperCategories) {
      const map = new Map<string, { color: string; icon?: string; totalByCurrency: Record<string, number>; localAmounts: LocalAmounts }>()
      for (const e of data) {
        const key = e.categoryName ?? 'Sin categoría'
        const color = e.categoryColor ?? '#6b7280'
        if (!map.has(key)) map.set(key, { color, icon: e.categoryIcon, totalByCurrency: {}, localAmounts: {} })
        const entry = map.get(key)!
        entry.totalByCurrency[e.currency] = (entry.totalByCurrency[e.currency] ?? 0) + e.amount
        if (e.currency !== localCurrency) accumulateLocalAmounts(entry.localAmounts, e.currency, e.localCurrencyAmount)
      }
      return Array.from(map.entries()).map(([name, v]) => ({
        name, color: v.color, icon: v.icon, totalByCurrency: v.totalByCurrency, localAmounts: v.localAmounts,
        localTotal: calcLocalTotal(v.totalByCurrency, v.localAmounts, localCurrency),
        isSuperCategory: false,
      })).sort((a, b) => b.localTotal - a.localTotal)
    }

    type SuperEntry = {
      color: string
      icon: string
      totalByCurrency: Record<string, number>
      localAmounts: LocalAmounts
      children: Map<string, { color: string; icon?: string; totalByCurrency: Record<string, number>; localAmounts: LocalAmounts }>
    }
    const superMap = new Map<string, SuperEntry>()
    const orphanMap = new Map<string, { color: string; icon?: string; totalByCurrency: Record<string, number>; localAmounts: LocalAmounts }>()

    for (const e of data) {
      const superCat = e.categoryId ? catToSuperCat.get(e.categoryId) : null

      if (superCat) {
        if (!superMap.has(superCat.name)) superMap.set(superCat.name, { color: superCat.color, icon: superCat.icon, totalByCurrency: {}, localAmounts: {}, children: new Map() })
        const entry = superMap.get(superCat.name)!
        entry.totalByCurrency[e.currency] = (entry.totalByCurrency[e.currency] ?? 0) + e.amount
        if (e.currency !== localCurrency) accumulateLocalAmounts(entry.localAmounts, e.currency, e.localCurrencyAmount)

        const childKey = e.categoryName ?? 'Sin categoría'
        if (!entry.children.has(childKey)) entry.children.set(childKey, { color: e.categoryColor ?? '#6b7280', icon: e.categoryIcon, totalByCurrency: {}, localAmounts: {} })
        const child = entry.children.get(childKey)!
        child.totalByCurrency[e.currency] = (child.totalByCurrency[e.currency] ?? 0) + e.amount
        if (e.currency !== localCurrency) accumulateLocalAmounts(child.localAmounts, e.currency, e.localCurrencyAmount)
      } else {
        const key = e.categoryName ?? 'Sin categoría'
        const color = e.categoryColor ?? '#6b7280'
        if (!orphanMap.has(key)) orphanMap.set(key, { color, icon: e.categoryIcon, totalByCurrency: {}, localAmounts: {} })
        const entry = orphanMap.get(key)!
        entry.totalByCurrency[e.currency] = (entry.totalByCurrency[e.currency] ?? 0) + e.amount
        if (e.currency !== localCurrency) accumulateLocalAmounts(entry.localAmounts, e.currency, e.localCurrencyAmount)
      }
    }

    const superItems: CatTotal[] = Array.from(superMap.entries()).map(([name, v]) => ({
      name, color: v.color, icon: v.icon, totalByCurrency: v.totalByCurrency, localAmounts: v.localAmounts,
      localTotal: calcLocalTotal(v.totalByCurrency, v.localAmounts, localCurrency),
      isSuperCategory: true,
      children: Array.from(v.children.entries()).map(([cName, c]) => ({
        name: cName, color: c.color, icon: c.icon, totalByCurrency: c.totalByCurrency, localAmounts: c.localAmounts,
        localTotal: calcLocalTotal(c.totalByCurrency, c.localAmounts, localCurrency),
      })).sort((a, b) => b.localTotal - a.localTotal),
    })).sort((a, b) => b.localTotal - a.localTotal)

    const orphanItems: CatTotal[] = Array.from(orphanMap.entries()).map(([name, v]) => ({
      name, color: v.color, icon: v.icon, totalByCurrency: v.totalByCurrency, localAmounts: v.localAmounts,
      localTotal: calcLocalTotal(v.totalByCurrency, v.localAmounts, localCurrency),
      isSuperCategory: false,
    })).sort((a, b) => b.localTotal - a.localTotal)

    return [...superItems, ...orphanItems]
  }, [data, superCategories, localCurrency, useSuperCategories])

  const paymentMethodTotals = useMemo((): CatTotal[] => {
    const map = new Map<number, { name: string; color: string; icon: string; totalByCurrency: Record<string, number>; localAmounts: LocalAmounts }>()
    for (const e of data) {
      const key = e.paymentMethodId ?? 0
      if (!map.has(key)) map.set(key, {
        name: e.paymentMethodName ?? 'Sin medio de pago',
        color: e.paymentMethodId ? PAYMENT_METHOD_COLOR : NO_PAYMENT_METHOD_COLOR,
        icon: e.paymentMethodType ? PAYMENT_METHOD_ICONS[e.paymentMethodType] : 'help-circle-outline',
        totalByCurrency: {},
        localAmounts: {},
      })
      const entry = map.get(key)!
      entry.totalByCurrency[e.currency] = (entry.totalByCurrency[e.currency] ?? 0) + e.amount
      if (e.currency !== localCurrency) accumulateLocalAmounts(entry.localAmounts, e.currency, e.localCurrencyAmount)
    }
    return Array.from(map.values()).map(v => ({
      name: v.name, color: v.color, icon: v.icon, totalByCurrency: v.totalByCurrency, localAmounts: v.localAmounts,
      localTotal: calcLocalTotal(v.totalByCurrency, v.localAmounts, localCurrency),
      isSuperCategory: false,
    })).sort((a, b) => b.localTotal - a.localTotal)
  }, [data, localCurrency])

  const rows = groupBy === 'category' ? displayTotals : paymentMethodTotals

  const grandTotal = useMemo(() => rows.reduce((s, c) => s + c.localTotal, 0), [rows])

  const currencyTotals = useMemo(() =>
    data.reduce<Record<string, number>>((acc, e) => {
      acc[e.currency] = (acc[e.currency] ?? 0) + e.amount
      return acc
    }, {}),
  [data])
  const currencyEntries = Object.entries(currencyTotals)

  const grandTotalLocal = useMemo(() => {
    const local = data.filter(e => e.currency === localCurrency).reduce((s, e) => s + e.amount, 0)
    const foreign = data.filter(e => e.currency !== localCurrency).reduce((s, e) => s + (e.localCurrencyAmount ?? 0), 0)
    const hasUnknown = data.some(e => e.currency !== localCurrency && e.localCurrencyAmount == null)
    return { total: local + foreign, hasUnknown }
  }, [data, localCurrency])

  const localByCurrency = useMemo(() => {
    const map = new Map<string, { total: number; hasUnknown: boolean }>()
    for (const e of data) {
      if (e.currency === localCurrency) continue
      if (!map.has(e.currency)) map.set(e.currency, { total: 0, hasUnknown: false })
      const entry = map.get(e.currency)!
      if (e.localCurrencyAmount != null) entry.total += e.localCurrencyAmount
      else entry.hasUnknown = true
    }
    return map
  }, [data, localCurrency])

  const hasMultiCurrency = currencyEntries.length > 1
  const hasData = !isLoading && !error && data.length > 0

  function toggleSuperCat(name: string) {
    setExpandedSuperCats(prev => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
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

          {/* Analista IA */}
          <TouchableOpacity onPress={() => router.push('/analyst')} activeOpacity={0.85}>
            <LinearGradient
              colors={['#20458a', 'rgba(16,25,64,0.5)', 'rgba(13,20,44,0)', 'rgba(13,20,44,0)', 'rgba(41,24,67,0.5)', '#3a184c']}
              locations={[0, 0.15, 0.30, 0.70, 0.95, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.analystCard}
            >
              <View style={styles.analystIconCircle}>
                <GradientIcon name="sparkles-outline" size={22} />
              </View>
              <View style={styles.analystTextWrap}>
                <Text style={styles.analystTitle}>Analista IA</Text>
                <Text style={styles.analystSubtitle}>Pregúntale cómo mejorar tus gastos o ahorrar para una meta</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#a78bfa" />
            </LinearGradient>
          </TouchableOpacity>

          {/* Period filter */}
          <View style={styles.filterRow}>
            {(['today', 'week', 'month', 'custom'] as Period[]).map(p => (
              <TouchableOpacity
                key={p}
                style={[styles.filterBtn, period === p && styles.filterBtnActive]}
                onPress={() => { if (p === 'custom') setShowPeriodModal(true); else { setPeriod(p); setPeriodOffset(0) } }}
              >
                <Text style={[styles.filterText, period === p && styles.filterTextActive]}>
                  {p === 'today' ? 'Hoy' : p === 'week' ? 'Semana' : p === 'month' ? 'Mes' : 'Periodo'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <PeriodNavigator period={period} offset={periodOffset} onChange={setPeriodOffset} />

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

          {!isLoading && !error && data.length === 0 && (
            <View style={styles.centered}>
              <Ionicons name="bar-chart-outline" size={48} color="#374151" />
              <Text style={styles.emptyText}>Sin gastos en este período</Text>
            </View>
          )}

          {hasData && (
            <>
              {/* Ver por categoría o por medio de pago */}
              <View style={styles.filterRow}>
                {(['category', 'paymentMethod'] as GroupBy[]).map(g => (
                  <TouchableOpacity
                    key={g}
                    style={[styles.filterBtn, groupBy === g && styles.filterBtnActive]}
                    onPress={() => setGroupBy(g)}
                  >
                    <Text style={[styles.filterText, groupBy === g && styles.filterTextActive]}>
                      {g === 'category' ? 'Por categoría' : 'Por medio de pago'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Donut chart */}
              {groupBy === 'category' && grandTotal > 0 && (
                <DonutChart data={displayTotals} grandTotal={grandTotal} localCurrency={localCurrency} />
              )}

              {/* Summary card */}
              <TouchableOpacity
                style={styles.summaryCard}
                onPress={() => setShowSummary(v => !v)}
                activeOpacity={0.8}
              >
                <View style={styles.summaryHeader}>
                  <Text style={styles.summaryDate}>{startDate} — {endDate}</Text>
                  <Ionicons name={showSummary ? 'chevron-up' : 'chevron-down'} size={16} color="#6b7280" />
                </View>
                {showSummary && (
                  <>
                    {currencyEntries.length > 1 ? (
                      <View style={styles.summaryTotalsRow}>
                        {currencyEntries.map(([currency, total]) => (
                          <View key={currency}>
                            <Text style={styles.summaryAmount}>{currencySymbol(currency)}{fmt(total)}</Text>
                            <Text style={styles.summaryCurrencyLabel}>{currency}</Text>
                          </View>
                        ))}
                      </View>
                    ) : currencyEntries.length === 1 ? (
                      <Text style={styles.summaryAmountLarge}>
                        {currencySymbol(currencyEntries[0][0])}{fmt(currencyEntries[0][1])}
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
                                {localEquiv ? `(${currencySymbol(localCurrency)}${fmt(localEquiv.total)}${localEquiv.hasUnknown ? ' ~' : ''}) ` : ''}
                                {currencySymbol(currency)}{fmt(total)}
                              </Text>
                            </View>
                          )
                        })}
                        <View style={[styles.summaryRow, styles.summaryGrandTotalRow]}>
                          <Text style={styles.summaryGrandTotalLabel}>
                            Gran total ({localCurrency}){grandTotalLocal.hasUnknown ? ' ~' : ''}
                          </Text>
                          <Text style={styles.summaryGrandTotalValue}>
                            {currencySymbol(localCurrency)}{fmt(grandTotalLocal.total)}
                          </Text>
                        </View>
                      </View>
                    )}
                  </>
                )}
              </TouchableOpacity>

              {/* Super category toggle */}
              {groupBy === 'category' && (superCategories.length > 0 || categories.length > 0) && (
                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => setUseSuperCategories(v => !v)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.checkbox, useSuperCategories && styles.checkboxChecked]}>
                    {useSuperCategories && <Text style={styles.checkboxTick}>✓</Text>}
                  </View>
                  <Text style={styles.checkboxLabel}>Mostrar super categorías</Text>
                </TouchableOpacity>
              )}

              {/* Category rows */}
              <View style={styles.categoriesList}>
                {rows.map((cat, i) => {
                  const pct = grandTotal > 0 ? (cat.localTotal / grandTotal) * 100 : 0
                  const isExpanded = expandedSuperCats.has(cat.name)
                  return (
                    <View key={`${cat.name}-${i}`}>
                      <TouchableOpacity
                        activeOpacity={cat.isSuperCategory ? 0.7 : 1}
                        onPress={() => cat.isSuperCategory && toggleSuperCat(cat.name)}
                        style={styles.catRow}
                      >
                        <View style={styles.catLeft}>
                          {cat.isSuperCategory ? (
                            <Ionicons
                              name={isExpanded ? 'chevron-down' : 'chevron-forward'}
                              size={14}
                              color={cat.color}
                              style={{ marginRight: 6 }}
                            />
                          ) : null}
                          <CategoryIcon icon={cat.icon} color={cat.color} size={22} style={{ marginRight: 8 }} />
                          <Text style={styles.catName} numberOfLines={1}>{cat.name}</Text>
                        </View>
                        <View style={styles.catRight}>
                          <Text style={styles.catPct}>{pct.toFixed(1)}%</Text>
                          <AmountLines
                            totalByCurrency={cat.totalByCurrency}
                            localAmounts={cat.localAmounts}
                            localCurrency={localCurrency}
                            style={styles.catAmounts}
                          />
                        </View>
                      </TouchableOpacity>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${pct}%` as any, backgroundColor: cat.color }]} />
                      </View>

                      {cat.isSuperCategory && isExpanded && cat.children?.map((child, ci) => {
                        const childPct = grandTotal > 0 ? (child.localTotal / grandTotal) * 100 : 0
                        return (
                          <View key={`${child.name}-${ci}`} style={styles.childContainer}>
                            <View style={styles.catRow}>
                              <View style={styles.catLeft}>
                                <CategoryIcon icon={child.icon} color={child.color} size={18} style={{ marginRight: 8 }} />
                                <Text style={[styles.catName, styles.childName]} numberOfLines={1}>{child.name}</Text>
                              </View>
                              <View style={styles.catRight}>
                                <Text style={[styles.catPct, styles.childPct]}>{childPct.toFixed(1)}%</Text>
                                <AmountLines
                                  totalByCurrency={child.totalByCurrency}
                                  localAmounts={child.localAmounts}
                                  localCurrency={localCurrency}
                                  style={styles.catAmounts}
                                />
                              </View>
                            </View>
                            <View style={styles.progressTrack}>
                              <View style={[styles.progressFill, { width: `${childPct}%` as any, backgroundColor: child.color }]} />
                            </View>
                          </View>
                        )
                      })}
                    </View>
                  )
                })}
              </View>
            </>
          )}
        </ScrollView>

        {/* Custom period modal */}
        <Modal visible={showPeriodModal} animationType="slide" transparent onRequestClose={() => setShowPeriodModal(false)}>
          <View style={styles.periodOverlay}>
            <View style={styles.periodSheet}>
              <Text style={styles.periodTitle}>Seleccionar periodo</Text>
              <Text style={styles.periodHint}>
                {!rangeStart ? 'Toca el día de inicio' : !rangeEnd ? 'Toca el día de fin' : `${rangeStart}  →  ${rangeEnd}`}
              </Text>
              <Calendar
                markingType="period"
                markedDates={buildMarkedDates(rangeStart, rangeEnd)}
                onDayPress={(day: { dateString: string }) => {
                  if (!rangeStart || (rangeStart && rangeEnd)) { setRangeStart(day.dateString); setRangeEnd('') }
                  else if (day.dateString < rangeStart) { setRangeEnd(rangeStart); setRangeStart(day.dateString) }
                  else setRangeEnd(day.dateString)
                }}
                theme={{
                  backgroundColor: '#1f2937', calendarBackground: '#1f2937',
                  dayTextColor: '#f9fafb', monthTextColor: '#ffffff',
                  arrowColor: '#4ade80', todayTextColor: '#4ade80',
                  textDisabledColor: '#4b5563', selectedDayBackgroundColor: '#16a34a',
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
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 32 },
  analystCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#3730a366',
    overflow: 'hidden',
  },
  analystIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  analystTextWrap: { flex: 1 },
  analystTitle: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  analystSubtitle: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  filterBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: '#1f2937', alignItems: 'center' },
  filterBtnActive: { backgroundColor: '#16a34a' },
  filterText: { color: '#9ca3af', fontWeight: '500', fontSize: 14 },
  filterTextActive: { color: '#ffffff' },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 64, gap: 12 },
  errorText: { color: '#f87171', fontSize: 14, textAlign: 'center' },
  emptyText: { color: '#6b7280', fontSize: 14 },
summaryCard: { backgroundColor: '#1f2937', borderWidth: 1, borderColor: '#374151', borderRadius: 12, padding: 16, marginBottom: 12 },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryDate: { color: '#9ca3af', fontSize: 12 },
  summaryAmount: { color: '#4ade80', fontSize: 28, fontWeight: '700' },
  summaryAmountLarge: { color: '#4ade80', fontSize: 36, fontWeight: '700', marginTop: 2 },
  summaryTotalsRow: { flexDirection: 'row', gap: 20, marginTop: 2 },
  summaryCurrencyLabel: { color: '#6b7280', fontSize: 11, marginTop: 2 },
  summaryPeriodLabel: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  summaryBreakdown: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#374151', gap: 4 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryRowLabel: { color: '#9ca3af', fontSize: 13 },
  summaryRowValue: { color: '#e5e7eb', fontSize: 13 },
  summaryGrandTotalRow: { paddingTop: 4 },
  summaryGrandTotalLabel: { color: '#d1d5db', fontSize: 13, fontWeight: '600' },
  summaryGrandTotalValue: { color: '#4ade80', fontSize: 13, fontWeight: '600' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', paddingBottom: 10, gap: 8 },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: '#374151', backgroundColor: '#1f2937', alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: '#16a34a', borderColor: '#16a34a' },
  checkboxTick: { color: '#ffffff', fontSize: 12, fontWeight: '700', lineHeight: 14 },
  checkboxLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '500' },
  categoriesList: { gap: 4 },
  catRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  catLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, paddingRight: 8 },
  catRight: { alignItems: 'flex-end', flexShrink: 0 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8, flexShrink: 0 },
  dotSmall: { width: 8, height: 8, borderRadius: 4, marginRight: 8, flexShrink: 0 },
  catName: { color: '#e5e7eb', fontSize: 14, fontWeight: '500', flex: 1 },
  childName: { color: '#9ca3af', fontSize: 13 },
  catPct: { color: '#6b7280', fontSize: 12, marginBottom: 2 },
  childPct: { fontSize: 11 },
  catAmounts: { alignItems: 'flex-end' },
  amountLine: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'flex-end' },
  amountText: { color: '#4ade80', fontSize: 14, fontWeight: '600' },
  currencyLabel: { color: '#6b7280', fontSize: 11 },
  conversion: { color: '#6b7280', fontSize: 11 },
  progressTrack: { height: 4, backgroundColor: '#374151', borderRadius: 2, marginBottom: 8, overflow: 'hidden' },
  progressFill: { height: 4, borderRadius: 2 },
  childContainer: { paddingLeft: 22 },
  periodOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  periodSheet: { backgroundColor: '#1f2937', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40 },
  periodTitle: { color: '#ffffff', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  periodHint: { color: '#9ca3af', fontSize: 13, marginBottom: 12, textAlign: 'center' },
  periodActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  periodCancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#374151', alignItems: 'center' },
  periodCancelText: { color: '#d1d5db', fontWeight: '600' },
  periodApplyBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#16a34a', alignItems: 'center' },
  periodApplyBtnDisabled: { backgroundColor: '#374151' },
  periodApplyText: { color: '#ffffff', fontWeight: '600' },
})
