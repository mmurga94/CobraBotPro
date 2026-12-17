import { useEffect, useRef, useState } from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Ionicons } from '@expo/vector-icons'
import { GradientIcon } from '@/components/GradientIcon'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { formatMoney as fmt } from '@/features/goals/utils'
import { BudgetPeriodView, BudgetStatus, BudgetStatusItem } from '../api/budgetsApi'
import { ProgressBar, statusColor } from './BudgetCards'

const MAX_ROWS = 3

type Period = 'Month' | 'Week'
const PERIODS: Period[] = ['Month', 'Week']
const LABELS: Record<Period, string> = { Month: 'Mes', Week: 'Semana' }

// La vista que eligió (deslizando o tocando "Mes" / "Semana"): se recuerda entre pantallas y al volver a abrir la app.
const STORAGE_KEY = 'budgets:left-card-period'
let chosenPeriod: Period | null = null

// La tarjeta va en la lista de Gastos (padding 12) y tiene borde de 1: hasta medirla, cada página mide esto.
const estimatedPageWidth = (windowWidth: number) => windowWidth - 2 * 12 - 2

function viewOf(b: BudgetStatusItem, period: Period): BudgetPeriodView | null {
  return period === 'Week' ? b.thisWeek : b.thisMonth
}

function ratio(v: BudgetPeriodView): number {
  return v.amount > 0 ? v.spent / v.amount : v.spent > 0 ? 1 : 0
}

/**
 * "Te queda": lo que le queda en sus presupuestos variables este mes o esta semana (se desliza de una a otra) y
 * cuánto es por día. Primero los que están más cerca del límite. Los fijos (alquiler, cuotas) no van: se pagan sí o
 * sí. La semana de un presupuesto sin tope semanal es la parte del mes que le toca; los números vienen del backend.
 */
export function BudgetLeftCard({ status, symbol, onPress }: {
  status: BudgetStatus | null
  symbol: string
  onPress: () => void
}) {
  const { width: windowWidth } = useWindowDimensions()
  const [period, setPeriod] = useState<Period>(chosenPeriod ?? 'Month')
  const [pageWidth, setPageWidth] = useState(() => estimatedPageWidth(windowWidth))
  const scrollRef = useRef<ScrollView>(null)
  const periodRef = useRef(period)
  periodRef.current = period
  // Solo al tocar "Mes" / "Semana" la página se desliza; al deslizar ya está ahí.
  const animateNext = useRef(false)

  useEffect(() => {
    if (chosenPeriod) return
    AsyncStorage.getItem(STORAGE_KEY)
      .then(saved => {
        if (saved !== 'Month' && saved !== 'Week') return
        chosenPeriod = saved
        setPeriod(saved)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ x: PERIODS.indexOf(period) * pageWidth, animated: animateNext.current })
    animateNext.current = false
  }, [period, pageWidth])

  const choose = (next: Period, byTap: boolean) => {
    if (next === periodRef.current) return
    animateNext.current = byTap
    chosenPeriod = next
    setPeriod(next)
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {})
  }

  const variables = (status?.budgets ?? []).filter(b => b.kind === 'Variable')
  if (!status || variables.length === 0) return null

  // Un backend anterior no manda la semana: queda solo el mes, sin deslizar.
  const hasWeek = variables.some(b => b.thisWeek)
  const shown = hasWeek ? period : 'Month'

  const page = (p: Period) => (
    <PeriodPage key={p} period={p} budgets={variables} status={status} symbol={symbol} width={pageWidth} onPress={onPress} />
  )

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <GradientIcon name="wallet-outline" size={16} />
        <Text style={styles.title}>Te queda</Text>
        {hasWeek && (
          <View style={styles.toggle}>
            {PERIODS.map(p => (
              <TouchableOpacity
                key={p}
                onPress={() => choose(p, true)}
                style={[styles.toggleOption, p === shown && styles.toggleOptionActive]}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8 }}
              >
                <Text style={[styles.toggleText, p === shown && styles.toggleTextActive]}>{LABELS[p]}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <TouchableOpacity onPress={onPress} hitSlop={10} accessibilityLabel="Ver presupuestos">
          <Ionicons name="chevron-forward" size={16} color="#a78bfa" />
        </TouchableOpacity>
      </View>

      {hasWeek ? (
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          onLayout={e => {
            const width = e.nativeEvent.layout.width
            setPageWidth(width)
            scrollRef.current?.scrollTo({ x: PERIODS.indexOf(periodRef.current) * width, animated: false })
          }}
          onMomentumScrollEnd={e => choose(e.nativeEvent.contentOffset.x >= pageWidth / 2 ? 'Week' : 'Month', false)}
        >
          {PERIODS.map(page)}
        </ScrollView>
      ) : (
        page('Month')
      )}
    </View>
  )
}

function PeriodPage({ period, budgets, status, symbol, width, onPress }: {
  period: Period
  budgets: BudgetStatusItem[]
  status: BudgetStatus
  symbol: string
  width: number
  onPress: () => void
}) {
  const rows = budgets
    .flatMap(b => {
      const v = viewOf(b, period)
      return v ? [{ b, v }] : []
    })
    .sort((x, y) => ratio(y.v) - ratio(x.v))
  const visible = rows.slice(0, MAX_ROWS)
  const more = rows.length - visible.length
  const hasShare = visible.some(r => r.v.isShare)

  return (
    <TouchableOpacity style={[styles.page, { width }]} onPress={onPress} activeOpacity={0.8}>
      {visible.map(({ b, v }) => (
        <BudgetRow key={b.id} budget={b} view={v} period={period} status={status} symbol={symbol} />
      ))}
      {(hasShare || more > 0) && (
        <View style={styles.footer}>
          <Text style={styles.hint} numberOfLines={2}>
            {hasShare ? 'Sin tope semanal: la parte del mes que le toca a esta semana.' : ''}
          </Text>
          {more > 0 && <Text style={styles.more}>Ver {more} más</Text>}
        </View>
      )}
    </TouchableOpacity>
  )
}

function BudgetRow({ budget: b, view: v, period, status, symbol }: {
  budget: BudgetStatusItem
  view: BudgetPeriodView
  period: Period
  status: BudgetStatus
  symbol: string
}) {
  const pct = v.amount > 0 ? (v.spent / v.amount) * 100 : v.spent > 0 ? 100 : 0
  const label = period === 'Week' ? 'esta semana' : 'este mes'
  const until = period === 'Week' && v.end === status.weekEnd ? 'hasta el domingo' : 'hasta fin de mes'

  let detail: string
  if (v.available > 0) detail = `${symbol}${fmt(v.perDay)} por día ${until}`
  else if (v.limitedByMonth)
    detail = b.monthRemaining < 0 ? `Te pasaste del mes por ${symbol}${fmt(-b.monthRemaining)}` : 'Llegaste al límite del mes'
  else if (v.available < 0) detail = `Te pasaste por ${symbol}${fmt(-v.available)} ${label}`
  else detail = `Llegaste al límite ${label}`

  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <CategoryIcon icon={b.icon} color={b.color} size={30} />
        <View style={styles.rowText}>
          <Text style={styles.name} numberOfLines={1}>{b.name}</Text>
          <Text style={styles.detail} numberOfLines={1}>{detail}</Text>
        </View>
        <View style={styles.amountCol}>
          <Text style={[styles.amount, v.available <= 0 && { color: '#ef4444' }]}>
            {b.hasUnknown ? '~' : ''}{symbol}{fmt(Math.max(v.available, 0))}
          </Text>
          <Text style={styles.period}>{label}</Text>
        </View>
      </View>
      {/* Pasado de la semana o del mes: rojo aunque la barra no llegue (p. ej. sin monto para la semana). */}
      <ProgressBar pct={pct} color={v.available < 0 ? '#ef4444' : statusColor(pct)} />
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 10,
    paddingTop: 12,
    paddingBottom: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.06)',
    overflow: 'hidden',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, paddingHorizontal: 14 },
  title: { flex: 1, color: '#e5e7eb', fontSize: 13, fontWeight: '600' },
  toggle: {
    flexDirection: 'row',
    padding: 2,
    marginRight: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  toggleOption: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: 'transparent' },
  toggleOptionActive: { backgroundColor: '#a78bfa1a', borderColor: '#a78bfa66' },
  toggleText: { color: '#9ca3af', fontSize: 11, fontWeight: '600' },
  toggleTextActive: { color: '#c4b5fd' },
  page: { paddingHorizontal: 14 },
  row: { paddingTop: 4 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  rowText: { flex: 1, minWidth: 0 },
  name: { color: '#e5e7eb', fontSize: 13, fontWeight: '500' },
  detail: { color: '#9ca3af', fontSize: 11, marginTop: 1 },
  amountCol: { alignItems: 'flex-end', flexShrink: 0 },
  amount: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  period: { color: '#9ca3af', fontSize: 10 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 2, paddingBottom: 6 },
  hint: { flex: 1, color: '#6b7280', fontSize: 10, lineHeight: 14 },
  more: { color: '#a78bfa', fontSize: 11, fontWeight: '600' },
})
