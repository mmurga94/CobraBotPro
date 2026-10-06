import { useCallback, useMemo, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { GradientIcon } from '@/components/GradientIcon'
import { cardStyles, GlassCard, HighlightCard, SectionTitle, Separator } from '@/features/analysis/components/AnalysisCards'
import { ChipGroup } from '@/features/analysis/components/Choices'
import { DeltaBadge } from '@/features/analysis/components/DeltaBadge'
import { DayStrip } from '@/features/analysis/components/HabitCharts'
import { MonthTrendCard } from '@/features/analysis/components/MonthTrendCard'
import { useExpenseHistory } from '@/features/analysis/hooks/useExpenseHistory'
import {
  MIN_DAYS_FOR_FREQUENCY, NO_CATEGORY_COLOR, NO_CATEGORY_NAME, WEEKDAY_NAMES, activeDates, addDays, addMonths,
  capitalize, categoryKey, categoryTrends, daysBetween, descriptionGroups, frequencyLabel, inRange, monthEnd,
  monthName, monthRange, monthShort, monthStart, paceVsPreviousMonth, projectMonthEnd, scopeFilter, shortDate, sum,
  toAnalysisExpenses, weekStats, weekdayOf,
} from '@/features/analysis/utils/analytics'
import { money, withAlpha } from '@/features/analysis/utils/format'
import { buildMonthBars, monthTitle } from '@/features/analysis/utils/monthBars'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { useExpenseCategories } from '@/features/expenses/hooks/useExpenseCategories'
import { useExpenseSuperCategories } from '@/features/expenses/hooks/useExpenseSuperCategories'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

const TOP_PLACES = 5

/**
 * Análisis de una categoría, una super categoría ('super:<id>') o lo que no tiene categoría ('none'):
 * cuánto se gastó cada mes de los últimos 6 o 12, si fue más o menos que el anterior, y sus hábitos
 * (cada cuánto, ticket, día de la semana, dónde).
 */
export default function CategoryAnalysisScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { key = 'none' } = useLocalSearchParams<{ key?: string }>()
  const [range, setRange] = useState<6 | 12>(6)

  const { localCurrency } = useUserSettings()
  const { categories } = useExpenseCategories()
  const { superCategories } = useExpenseSuperCategories()
  const history = useExpenseHistory()
  useFocusEffect(useCallback(() => { history.refetch() }, [history.refetch]))

  const today = toLocalIsoDate(new Date())
  const currentMonth = today.slice(0, 7)
  const lastMonth = addMonths(currentMonth, -1)
  const all = useMemo(() => toAnalysisExpenses(history.data, localCurrency).items, [history.data, localCurrency])

  const meta = useMemo(() => {
    if (key === 'none') return { name: NO_CATEGORY_NAME, color: NO_CATEGORY_COLOR, icon: undefined as string | undefined, subtitle: 'Gastos sin categoría', categoryIds: [] as number[] }
    if (key.startsWith('super:')) {
      const sc = superCategories.find(s => `super:${s.id}` === key)
      if (!sc) return null
      const count = sc.categories.length
      return { name: sc.name, color: sc.color, icon: sc.icon, subtitle: `Super categoría · ${count} ${count === 1 ? 'categoría' : 'categorías'}`, categoryIds: sc.categories.map(c => c.id) }
    }
    const cat = categories.find(c => `cat:${c.id}` === key)
    if (cat) return { name: cat.name, color: cat.color, icon: cat.icon, subtitle: cat.superCategoryName ?? 'Categoría', categoryIds: [cat.id] }
    // Si la caché de categorías todavía no llegó, los propios gastos traen nombre, color e ícono.
    const sample = all.find(e => categoryKey(e) === key)
    return sample
      ? { name: sample.categoryName, color: sample.categoryColor, icon: sample.categoryIcon, subtitle: 'Categoría', categoryIds: sample.categoryId != null ? [sample.categoryId] : [] }
      : null
  }, [key, categories, superCategories, all])

  const items = useMemo(() => (meta ? all.filter(scopeFilter(key, meta.categoryIds)) : []), [all, key, meta])
  const firstMonth = useMemo(() => all.reduce((min, e) => (e.monthKey < min ? e.monthKey : min), currentMonth), [all, currentMonth])
  const months = useMemo(() => monthRange(currentMonth, range).filter(m => m >= firstMonth), [currentMonth, range, firstMonth])
  const rangeFrom = monthStart(months[0])
  const rangeTo = monthEnd(currentMonth)

  const chart = useMemo(() => buildMonthBars(items, today, range, firstMonth, localCurrency), [items, today, range, firstMonth, localCurrency])
  const pace = useMemo(() => paceVsPreviousMonth(items, today), [items, today])
  const projection = useMemo(() => projectMonthEnd(items, today), [items, today])

  const share = useMemo(() => {
    const total = sum(inRange(all, rangeFrom, rangeTo))
    const mine = sum(inRange(items, rangeFrom, rangeTo))
    const rank = key.startsWith('cat:') || key === 'none'
      ? categoryTrends(all, months, currentMonth).findIndex(t => t.key === key) + 1
      : 0
    return { total, mine, rank }
  }, [all, items, rangeFrom, rangeTo, key, months, currentMonth])

  // Cada cuánto: del mes pasado si este recién empieza, si no de lo que va del mes.
  const habits = useMemo(() => {
    const day = Number(today.slice(8, 10))
    const useLastMonth = day < 10
    const refMonth = useLastMonth ? lastMonth : currentMonth
    const refFrom = monthStart(refMonth)
    const refTo = useLastMonth ? monthEnd(lastMonth) : today
    const otherFrom = useLastMonth ? monthStart(currentMonth) : monthStart(lastMonth)
    const otherTo = useLastMonth ? today : monthEnd(lastMonth)

    const refItems = inRange(items, refFrom, refTo)
    const active = activeDates(items, refFrom, refTo)
    const windowDays = daysBetween(refFrom, refTo)
    const otherActive = activeDates(items, otherFrom, otherTo).size
    const otherDays = daysBetween(otherFrom, otherTo)
    const strip: { date: string; active: boolean; weekend: boolean }[] = []
    for (let d = refFrom; d <= refTo; d = addDays(d, 1)) strip.push({ date: d, active: active.has(d), weekend: weekdayOf(d) >= 5 })

    // Día de la semana y finde: con los meses completos del rango (de la categoría no se saca nada:
    // si es el alquiler, sus gastos grandes son justamente lo que hay que ver).
    const completeFrom = rangeFrom
    const completeTo = monthEnd(lastMonth)
    const week = completeFrom <= completeTo ? weekStats(items, completeFrom, completeTo) : null
    const priciest = week ? week.perWeekday.reduce((best, d, i) => (d.average > week.perWeekday[best].average ? i : best), 0) : 0

    return {
      useLastMonth,
      refMonth,
      refCount: refItems.length,
      refTotal: sum(refItems),
      activeDays: active.size,
      windowDays,
      label: windowDays >= MIN_DAYS_FOR_FREQUENCY && active.size > 0 ? frequencyLabel(active.size / (windowDays / 7)) : null,
      otherActive,
      otherDays,
      otherLabel: otherDays >= MIN_DAYS_FOR_FREQUENCY && otherActive > 0 ? frequencyLabel(otherActive / (otherDays / 7)) : null,
      strip,
      week,
      priciest,
    }
  }, [items, today, lastMonth, currentMonth, rangeFrom])

  const places = useMemo(
    () => descriptionGroups(inRange(items, rangeFrom, rangeTo)).sort((a, b) => b.total - a.total).slice(0, TOP_PLACES),
    [items, rangeFrom, rangeTo],
  )
  const biggest = useMemo(
    () => inRange(items, rangeFrom, rangeTo).reduce<(typeof items)[number] | null>((a, e) => (!a || e.amount > a.amount ? e : a), null),
    [items, rangeFrom, rangeTo],
  )

  const color = meta?.color ?? NO_CATEGORY_COLOR
  const name = meta?.name ?? ''
  const loading = !history.loaded || !meta

  const lastBar = chart.bars[chart.bars.length - 2]
  const maxValue = Math.max(1, ...chart.bars.map(b => b.value ?? 0))

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Volver">
          <FontAwesome name="arrow-left" size={18} color="#9ca3af" />
        </TouchableOpacity>
        {meta && <CategoryIcon icon={meta.icon} color={color} size={34} />}
        <View style={styles.headerTexts}>
          <Text style={styles.headerTitle} numberOfLines={1}>{name}</Text>
          {meta && <Text style={styles.headerSubtitle} numberOfLines={1}>{meta.subtitle}</Text>}
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          {!history.loaded && history.error ? (
            <Text style={styles.errorText}>{history.error}</Text>
          ) : (
            <ActivityIndicator size="large" color="#a78bfa" />
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}>
          <ChipGroup
            options={[{ value: 6, label: '6 meses' }, { value: 12, label: '12 meses' }]}
            value={range}
            onChange={setRange}
          />

          {share.mine === 0 ? (
            <View style={styles.centered}>
              <Ionicons name="stats-chart-outline" size={48} color="#374151" />
              <Text style={styles.emptyText}>Sin gastos en {name} en los últimos {range} meses</Text>
            </View>
          ) : (
            <>
              <HighlightCard>
                <Text style={cardStyles.label}>Promedio mensual · últimos {range} meses</Text>
                <Text style={styles.bigAmount}>{chart.average != null ? money(chart.average, localCurrency) : '—'}</Text>
                <Separator />
                <View style={styles.statsRow}>
                  {lastBar && lastBar.value != null && (
                    <View style={styles.stat}>
                      <Text style={cardStyles.smallLabel}>{capitalize(monthName(lastMonth))}</Text>
                      <View style={styles.statLine}>
                        <Text style={cardStyles.statValue}>{money(lastBar.value, localCurrency)}</Text>
                        <DeltaBadge change={lastBar.change} />
                      </View>
                    </View>
                  )}
                  <View style={styles.stat}>
                    <Text style={cardStyles.smallLabel}>{capitalize(monthName(currentMonth))} · día {pace.day}</Text>
                    <View style={styles.statLine}>
                      <Text style={cardStyles.statValue}>{money(pace.current, localCurrency)}</Text>
                      <DeltaBadge change={pace.change} isNew={pace.previous === 0 && pace.current > 0} />
                    </View>
                  </View>
                </View>
                <Text style={[cardStyles.note, styles.cardNote]}>
                  Es el {Math.round((share.mine / Math.max(share.total, 1)) * 100)}% de todo lo que gastaste en estos meses
                  {share.rank > 0 ? `, tu ${share.rank}.ª categoría más grande.` : '.'}
                </Text>
              </HighlightCard>

              <MonthTrendCard
                chart={chart}
                pace={pace}
                projection={projection}
                today={today}
                localCurrency={localCurrency}
                color={color}
              />

              <SectionTitle title="Mes a mes" />
              <GlassCard>
                {chart.months.map((m, i) => ({ m, bar: chart.bars[i] })).reverse().filter(x => x.bar.value != null).map(({ m, bar }, i) => (
                  <View key={m} style={[styles.monthRow, i > 0 && cardStyles.rowBorder]}>
                    <View style={styles.monthTop}>
                      <Text style={styles.monthName}>{monthTitle(m, today)}{bar.isCurrent ? ' · en curso' : ''}</Text>
                      <View style={styles.monthRight}>
                        {bar.isCurrent
                          ? <DeltaBadge change={pace.change} isNew={pace.previous === 0 && pace.current > 0} suffix={pace.change !== null ? `al día ${pace.day}` : undefined} />
                          : <DeltaBadge change={bar.change} />}
                        <Text style={styles.monthAmount}>{money(bar.value ?? 0, localCurrency)}</Text>
                      </View>
                    </View>
                    <View style={styles.monthTrack}>
                      <View style={[styles.monthFill, { width: `${((bar.value ?? 0) / maxValue) * 100}%`, backgroundColor: bar.isCurrent ? withAlpha(color, '88') : color }]} />
                    </View>
                  </View>
                ))}
              </GlassCard>

              <SectionTitle title={`Tus hábitos en ${name}`} />
              <GlassCard style={styles.habitsCard}>
                <View style={styles.freqHeader}>
                  <View style={[styles.freqIcon, { backgroundColor: withAlpha(color, '33') }]}>
                    <Ionicons name="repeat" size={16} color={color} />
                  </View>
                  <View style={styles.freqTexts}>
                    <Text style={styles.freqTitle}>
                      {habits.useLastMonth ? `En ${monthName(habits.refMonth)}` : 'Este mes'}
                      {habits.label ? `: ${habits.label}` : habits.activeDays === 0 ? ': sin gastos' : ''}
                    </Text>
                    <Text style={cardStyles.label}>
                      {habits.activeDays} de {habits.windowDays} días
                      {habits.useLastMonth
                        ? ` · este mes llevas ${habits.otherActive} de ${habits.otherDays}`
                        : habits.otherLabel ? ` · en ${monthName(lastMonth)}: ${habits.otherLabel}` : ''}
                    </Text>
                  </View>
                </View>
                <DayStrip days={habits.strip} color={color} />
                <View style={styles.stripLabels}>
                  <Text style={styles.stripLabel}>{shortDate(habits.strip[0].date)}</Text>
                  <Text style={styles.stripLabel}>{shortDate(habits.strip[habits.strip.length - 1].date)}</Text>
                </View>

                <View style={styles.statGrid}>
                  <View style={styles.statTile}>
                    <Text style={cardStyles.smallLabel}>Ticket promedio</Text>
                    <Text style={cardStyles.statValue}>{habits.refCount > 0 ? money(habits.refTotal / habits.refCount, localCurrency) : '—'}</Text>
                    <Text style={styles.tileNote}>
                      {habits.refCount} {habits.refCount === 1 ? 'compra' : 'compras'} en {habits.useLastMonth ? monthShort(habits.refMonth) : 'el mes'}
                    </Text>
                  </View>
                  {habits.week && habits.week.perWeekday[habits.priciest].average > 0 && (
                    <View style={styles.statTile}>
                      <Text style={cardStyles.smallLabel}>Día que más gastas</Text>
                      <Text style={cardStyles.statValue}>{capitalize(WEEKDAY_NAMES[habits.priciest])}</Text>
                      <Text style={styles.tileNote}>{money(habits.week.perWeekday[habits.priciest].average, localCurrency)} en promedio</Text>
                    </View>
                  )}
                  {habits.week && (
                    <View style={styles.statTile}>
                      <Text style={cardStyles.smallLabel}>Entre semana</Text>
                      <Text style={cardStyles.statValue}>{money(habits.week.weekdayAverage, localCurrency)} / día</Text>
                      <Text style={styles.tileNote}>lunes a viernes</Text>
                    </View>
                  )}
                  {habits.week && (
                    <View style={styles.statTile}>
                      <Text style={cardStyles.smallLabel}>Fin de semana</Text>
                      <Text style={cardStyles.statValue}>{money(habits.week.weekendAverage, localCurrency)} / día</Text>
                      <Text style={[styles.tileNote, styles.tileAccent]}>
                        {habits.week.weekdayAverage > 0 && habits.week.weekendAverage > 0
                          ? habits.week.weekendAverage >= habits.week.weekdayAverage
                            ? `${(habits.week.weekendAverage / habits.week.weekdayAverage).toFixed(1)}× más que entre semana`
                            : `${(habits.week.weekdayAverage / habits.week.weekendAverage).toFixed(1)}× menos que entre semana`
                          : 'sábado y domingo'}
                      </Text>
                    </View>
                  )}
                </View>
              </GlassCard>

              {places.length > 0 && (
                <>
                  <SectionTitle title="Dónde más gastas" subtitle={`Últimos ${range} meses`} />
                  <GlassCard>
                    {places.map((p, i) => (
                      <View key={p.description} style={[cardStyles.row, i > 0 && cardStyles.rowBorder]}>
                        <Text style={styles.rank}>{i + 1}.</Text>
                        <View style={styles.placeTexts}>
                          <Text style={cardStyles.name} numberOfLines={1}>{p.description}</Text>
                          <Text style={cardStyles.note}>
                            {p.count} {p.count === 1 ? 'vez' : 'veces'} · ticket {money(p.total / p.count, localCurrency)}
                          </Text>
                        </View>
                        <Text style={cardStyles.amount}>{money(p.total, localCurrency)}</Text>
                      </View>
                    ))}
                  </GlassCard>
                </>
              )}

              {biggest && (
                <GlassCard style={styles.biggestCard}>
                  <View style={styles.biggestIcon}>
                    <Ionicons name="trending-up" size={16} color="#fb923c" />
                  </View>
                  <View style={styles.placeTexts}>
                    <Text style={cardStyles.smallLabel}>Tu gasto más grande en {range} meses</Text>
                    <Text style={cardStyles.name} numberOfLines={1}>{biggest.description} · {shortDate(biggest.date)}</Text>
                  </View>
                  <Text style={cardStyles.amount}>{money(biggest.amount, localCurrency)}</Text>
                </GlassCard>
              )}

              <TouchableOpacity
                style={styles.askBtn}
                activeOpacity={0.8}
                onPress={() => router.push({ pathname: '/analyst', params: { question: `¿Cómo puedo gastar menos en ${name}?` } })}
              >
                <GradientIcon name="sparkles-outline" size={16} />
                <Text style={styles.askText} numberOfLines={1}>¿Cómo gasto menos en {name}?</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      )}
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.10)',
  },
  backBtn: { padding: 4 },
  headerTexts: { flex: 1 },
  headerTitle: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
  headerSubtitle: { color: '#9ca3af', fontSize: 12, marginTop: 1 },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 64, paddingHorizontal: 24, gap: 12 },
  errorText: { color: '#f87171', fontSize: 14, textAlign: 'center' },
  emptyText: { color: '#6b7280', fontSize: 14, textAlign: 'center' },
  scrollContent: { padding: 12, gap: 12 },
  bigAmount: { color: '#ffffff', fontSize: 30, fontWeight: '800', marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, gap: 3 },
  statLine: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  cardNote: { marginTop: 10 },
  monthRow: { paddingVertical: 10, paddingHorizontal: 14, gap: 6 },
  monthTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  monthName: { color: '#e5e7eb', fontSize: 13, fontWeight: '600', flexShrink: 1 },
  monthRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  monthAmount: { color: '#ffffff', fontSize: 13, fontWeight: '700', minWidth: 76, textAlign: 'right' },
  monthTrack: { height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  monthFill: { height: 3, borderRadius: 2 },
  habitsCard: { padding: 14, gap: 10 },
  freqHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  freqIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  freqTexts: { flex: 1, gap: 1 },
  freqTitle: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  stripLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 },
  stripLabel: { color: '#6b7280', fontSize: 10 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  statTile: { width: '48%', flexGrow: 1, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.04)', paddingVertical: 10, paddingHorizontal: 12, gap: 2 },
  tileNote: { color: '#6b7280', fontSize: 10 },
  tileAccent: { color: '#c4b5fd' },
  rank: { width: 22, color: '#6b7280', fontSize: 12, fontWeight: '700' },
  placeTexts: { flex: 1, minWidth: 0, gap: 2 },
  biggestCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14 },
  biggestIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(251,146,60,0.14)' },
  askBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  askText: { color: '#c4b5fd', fontSize: 14, fontWeight: '600', flexShrink: 1 },
})
