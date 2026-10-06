import { useMemo, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { GradientIcon } from '@/components/GradientIcon'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { cardStyles, GlassCard, HighlightCard, SectionTitle, Separator } from './AnalysisCards'
import { ChipGroup } from './Choices'
import { DeltaBadge } from './DeltaBadge'
import { Sparkline } from './HabitCharts'
import { MonthTrendCard } from './MonthTrendCard'
import {
  AnalysisExpense, addMonths, capitalize, categoryTrends, monthName, monthRange, monthShort, paceVsPreviousMonth,
  projectMonthEnd,
} from '../utils/analytics'
import { money } from '../utils/format'
import { buildMonthBars } from '../utils/monthBars'

const VISIBLE_CATEGORIES = 8

type Props = {
  localCurrency: string
  today: string
  items: AnalysisExpense[]
  unknownCount: number
  loaded: boolean
  onOpenCategory: (key: string) => void
}

/** Cómo viene el gasto mes a mes (6 o 12 meses) y cada categoría contra su promedio. */
export function TrendsView({ localCurrency, today, items, unknownCount, loaded, onOpenCategory }: Props) {
  const [range, setRange] = useState<6 | 12>(6)
  const [showAll, setShowAll] = useState(false)

  const currentMonth = today.slice(0, 7)
  const lastMonth = addMonths(currentMonth, -1)
  const firstMonth = useMemo(
    () => items.reduce((min, e) => (e.monthKey < min ? e.monthKey : min), currentMonth),
    [items, currentMonth],
  )

  const chart = useMemo(
    () => buildMonthBars(items, today, range, firstMonth, localCurrency),
    [items, today, range, firstMonth, localCurrency],
  )
  const projection = useMemo(() => projectMonthEnd(items, today), [items, today])
  const pace = useMemo(() => paceVsPreviousMonth(items, today), [items, today])

  const trends = useMemo(
    () => categoryTrends(items, monthRange(currentMonth, range).filter(m => m >= firstMonth), currentMonth),
    [items, currentMonth, range, firstMonth],
  )

  if (!loaded) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#a78bfa" />
      </View>
    )
  }

  if (items.length === 0) {
    return (
      <View style={styles.centered}>
        <Ionicons name="trending-up-outline" size={48} color="#374151" />
        <Text style={styles.emptyText}>Cuando registres gastos vas a ver cómo cambian mes a mes</Text>
      </View>
    )
  }

  const highest = chart.complete.length > 0 ? chart.complete.reduce((a, x) => (x.value > a.value ? x : a)) : null
  const lowest = chart.complete.length > 0 ? chart.complete.reduce((a, x) => (x.value < a.value ? x : a)) : null
  const visibleTrends = showAll ? trends : trends.slice(0, VISIBLE_CATEGORIES)

  return (
    <View style={styles.container}>
      <ChipGroup
        options={[{ value: 6, label: '6 meses' }, { value: 12, label: '12 meses' }]}
        value={range}
        onChange={setRange}
      />

      <HighlightCard>
        <Text style={cardStyles.label}>Promedio mensual · últimos {range} meses</Text>
        {chart.average != null ? (
          <>
            <Text style={styles.bigAmount}>{money(chart.average, localCurrency)}</Text>
            <Separator />
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={cardStyles.smallLabel}>Mes más alto</Text>
                <Text style={styles.statValue}>{capitalize(monthShort(highest!.month))} · {money(highest!.value, localCurrency)}</Text>
              </View>
              <View style={styles.stat}>
                <Text style={cardStyles.smallLabel}>Mes más bajo</Text>
                <Text style={styles.statValue}>{capitalize(monthShort(lowest!.month))} · {money(lowest!.value, localCurrency)}</Text>
              </View>
            </View>
          </>
        ) : (
          <Text style={[cardStyles.note, styles.cardNote]}>Todavía no hay meses completos para sacar un promedio.</Text>
        )}
      </HighlightCard>

      <MonthTrendCard
        chart={chart}
        pace={pace}
        projection={projection}
        today={today}
        localCurrency={localCurrency}
        height={170}
      />

      <SectionTitle title="Por categoría" subtitle={`${capitalize(monthName(lastMonth))} contra su promedio`} />
      <GlassCard>
        {visibleTrends.map((trend, i) => (
          <TouchableOpacity
            key={trend.key}
            style={[cardStyles.row, i > 0 && cardStyles.rowBorder]}
            onPress={() => onOpenCategory(trend.key)}
            activeOpacity={0.7}
          >
            <CategoryIcon icon={trend.icon} color={trend.color} size={34} />
            <View style={styles.trendTexts}>
              <Text style={cardStyles.name} numberOfLines={1}>{trend.name}</Text>
              <Text style={cardStyles.note} numberOfLines={1}>prom. {money(trend.average, localCurrency)} al mes</Text>
            </View>
            <Sparkline values={trend.series} color={trend.color} lastIsCurrent barWidth={range === 6 ? 6 : 3} />
            <View style={styles.trendBadge}>
              {trend.lastComplete === 0 && trend.average > 0
                ? <Text style={styles.noSpend}>sin gastos</Text>
                : <DeltaBadge change={trend.change} />}
            </View>
            <GradientIcon name="chevron-forward" size={14} />
          </TouchableOpacity>
        ))}
        {trends.length > VISIBLE_CATEGORIES && (
          <TouchableOpacity style={[styles.showAll, cardStyles.rowBorder]} onPress={() => setShowAll(v => !v)} activeOpacity={0.7}>
            <Text style={styles.showAllText}>{showAll ? 'Ver menos' : `Ver todas (${trends.length})`}</Text>
          </TouchableOpacity>
        )}
      </GlassCard>

      <Text style={[cardStyles.note, styles.footer]}>
        El mes en curso no entra en los promedios. Toca una categoría para ver su historial y sus hábitos.
        {unknownCount > 0 ? ` ${unknownCount} gasto(s) en otra moneda sin tipo de cambio no se cuentan.` : ''}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 64, paddingHorizontal: 24, gap: 12 },
  emptyText: { color: '#6b7280', fontSize: 14, textAlign: 'center' },
  bigAmount: { color: '#ffffff', fontSize: 30, fontWeight: '800', marginTop: 4 },
  cardNote: { marginTop: 8 },
  statsRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, gap: 2 },
  statValue: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  trendTexts: { flex: 1, minWidth: 0, gap: 3 },
  trendBadge: { width: 58, flexDirection: 'row', justifyContent: 'flex-end' },
  noSpend: { color: '#6b7280', fontSize: 10, fontWeight: '600' },
  showAll: { paddingVertical: 12, alignItems: 'center' },
  showAllText: { color: '#c4b5fd', fontSize: 13, fontWeight: '600' },
  footer: { paddingHorizontal: 2 },
})
