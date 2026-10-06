import { useMemo, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { GradientIcon } from '@/components/GradientIcon'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { cardStyles, GlassCard, HighlightCard, SectionTitle } from './AnalysisCards'
import { ChipGroup } from './Choices'
import { FrequencyDots, HeatLegend, SpendingHeatmap, WeekdayChart } from './HabitCharts'
import {
  AnalysisExpense, HeatCell, MIN_DAYS_FOR_FREQUENCY, WEEKDAY_NAMES, addMonths, categoryFrequencies, dailyHeatmap,
  daysBetween, fixedPayments, halfMonthSplit, inRange, largeExpenseThreshold, monthEnd, monthRange, monthStart,
  monthlyTotals, repeatedExpenses, shortDate, weekStats, weekdayOf, withoutLarge,
} from '../utils/analytics'
import { compactMoney, money } from '../utils/format'

type HabitRange = 'month' | 'lastMonth' | '3m' | '6m'

const VISIBLE_FREQUENCIES = 8

type Props = {
  localCurrency: string
  today: string
  items: AnalysisExpense[]
  loaded: boolean
  onOpenCategory: (key: string) => void
}

/**
 * Hábitos de gasto: entre semana contra fin de semana, día de la semana, calendario, cada cuánto se
 * gasta en cada categoría, quincenas y lo que se repite. Los rangos de meses son meses completos.
 */
export function HabitsView({ localCurrency, today, items, loaded, onOpenCategory }: Props) {
  const [range, setRange] = useState<HabitRange>('3m')
  const [picked, setPicked] = useState<HeatCell | null>(null)

  const currentMonth = today.slice(0, 7)
  const lastMonth = addMonths(currentMonth, -1)
  const firstDate = useMemo(() => items.reduce((min, e) => (e.date < min ? e.date : min), today), [items, today])

  const span = useMemo(() => {
    const months = range === 'month' ? [] : range === 'lastMonth' ? [lastMonth] : monthRange(lastMonth, range === '3m' ? 3 : 6)
    let from = range === 'month' ? monthStart(currentMonth) : monthStart(months[0])
    const to = range === 'month' ? today : monthEnd(lastMonth)
    // Antes del primer gasto registrado no hay datos: contar esos días bajaría todos los promedios.
    if (from < firstDate) from = firstDate
    return { from, to, months, days: from <= to ? daysBetween(from, to) : 0 }
  }, [range, currentMonth, lastMonth, today, firstDate])

  const threshold = useMemo(() => largeExpenseThreshold(monthlyTotals(items, monthRange(lastMonth, 6))), [items, lastMonth])
  const inWindow = useMemo(() => (span.days > 0 ? inRange(items, span.from, span.to) : []), [items, span])
  const { kept, large } = useMemo(() => withoutLarge(inWindow, threshold), [inWindow, threshold])
  const week = useMemo(() => weekStats(kept, span.from, span.to), [kept, span])
  const heat = useMemo(() => dailyHeatmap(inWindow, span.from, span.to), [inWindow, span])
  const frequencies = useMemo(() => categoryFrequencies(inWindow, span.from, span.to), [inWindow, span])
  const split = useMemo(() => (span.months.length > 0 ? halfMonthSplit(kept, span.months) : null), [kept, span])
  // Los pagos fijos van aparte (siempre de los últimos 3 meses): en "lo que más se repite" quedarían
  // al fondo, porque se repiten una sola vez por mes.
  const fixed = useMemo(() => fixedPayments(items, lastMonth), [items, lastMonth])
  const repeated = useMemo(() => {
    const fixedNames = new Set(fixed.map(g => g.description.toLowerCase()))
    return repeatedExpenses(inWindow, 10).filter(r => !fixedNames.has(r.description.toLowerCase())).slice(0, 5)
  }, [inWindow, fixed])

  if (!loaded) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#a78bfa" />
      </View>
    )
  }

  const rangeChips = (
    <ChipGroup
      stretch
      options={[
        { value: 'month', label: 'Este mes' },
        { value: 'lastMonth', label: 'Mes pasado' },
        { value: '3m', label: '3 meses' },
        { value: '6m', label: '6 meses' },
      ]}
      value={range}
      onChange={r => {
        setRange(r)
        setPicked(null)
      }}
    />
  )

  if (inWindow.length === 0) {
    return (
      <View style={styles.container}>
        {rangeChips}
        <View style={styles.centered}>
          <Ionicons name="calendar-outline" size={48} color="#374151" />
          <Text style={styles.emptyText}>Sin gastos en este período</Text>
        </View>
      </View>
    )
  }

  const ratio = week.weekdayAverage > 0 ? week.weekendAverage / week.weekdayAverage : null
  const maxAverage = Math.max(week.weekdayAverage, week.weekendAverage, 1)
  const priciestDay = week.perWeekday.reduce((best, d, i) => (d.average > week.perWeekday[best].average ? i : best), 0)
  const largest = large.reduce<AnalysisExpense | null>((a, e) => (!a || e.amount > a.amount ? e : a), null)
  const visibleFrequencies = frequencies.slice(0, VISIBLE_FREQUENCIES)

  return (
    <View style={styles.container}>
      {rangeChips}
      <Text style={[cardStyles.note, styles.caption]}>
        {shortDate(span.from)} – {shortDate(span.to)} · {span.days} {span.days === 1 ? 'día' : 'días'}
      </Text>

      {(week.weekdayAverage > 0 || week.weekendAverage > 0) && (
        <HighlightCard style={styles.weekCard}>
          <View style={styles.iconTitle}>
            <GradientIcon name="calendar-outline" size={16} />
            <Text style={cardStyles.label}>Entre semana vs fin de semana</Text>
          </View>
          <Text style={styles.headline}>
            {ratio === null
              ? 'Gastas solo los fines de semana'
              : ratio === 0
                ? 'Gastas solo entre semana'
                : ratio >= 1.1
                  ? <>El fin de semana gastas <Text style={styles.headlineAccent}>{ratio.toFixed(1)}×</Text> más por día</>
                  : ratio <= 0.9
                    ? <>Entre semana gastas <Text style={styles.headlineAccent}>{(1 / ratio).toFixed(1)}×</Text> más por día</>
                    : 'Gastas parecido entre semana y el fin de semana'}
          </Text>
          <View style={styles.splitBars}>
            <View style={styles.splitItem}>
              <View style={styles.splitLabels}>
                <Text style={styles.splitLabel}>Lunes a viernes</Text>
                <Text style={styles.splitValue}>{money(week.weekdayAverage, localCurrency)} por día</Text>
              </View>
              <View style={styles.splitTrack}>
                <View style={[styles.splitFill, { width: `${(week.weekdayAverage / maxAverage) * 100}%`, backgroundColor: 'rgba(96,165,250,0.55)' }]} />
              </View>
            </View>
            <View style={styles.splitItem}>
              <View style={styles.splitLabels}>
                <Text style={styles.splitLabel}>Sábado y domingo</Text>
                <Text style={styles.splitValue}>{money(week.weekendAverage, localCurrency)} por día</Text>
              </View>
              <View style={styles.splitTrack}>
                <LinearGradient
                  colors={['#60a5fa', '#a78bfa']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.splitFill, { width: `${(week.weekendAverage / maxAverage) * 100}%` }]}
                />
              </View>
            </View>
          </View>
          {largest && threshold != null && (
            <Text style={styles.weekNote}>
              Sin contar {large.length === 1 ? 'un gasto grande y aislado' : `${large.length} gastos grandes y aislados`} (más
              de {money(threshold, localCurrency)}, como {largest.description}), que mueven el promedio del día en que caen.
            </Text>
          )}
        </HighlightCard>
      )}

      <GlassCard style={styles.paddedCard}>
        <Text style={styles.cardTitle}>Por día de la semana</Text>
        {week.perWeekday[priciestDay].average > 0 && (
          <Text style={cardStyles.label}>
            Tu día más caro es el <Text style={styles.accent}>{WEEKDAY_NAMES[priciestDay]}</Text>:{' '}
            {money(week.perWeekday[priciestDay].average, localCurrency)} en promedio
          </Text>
        )}
        <View style={styles.chartSpacing}>
          <WeekdayChart averages={week.perWeekday.map(d => d.average)} format={n => compactMoney(n, localCurrency)} />
        </View>
      </GlassCard>

      <GlassCard style={styles.paddedCard}>
        <View style={styles.heatHeader}>
          <View style={styles.heatTitles}>
            <Text style={styles.cardTitle}>Calendario de gastos</Text>
            <Text style={cardStyles.label}>
              {picked
                ? `${WEEKDAY_NAMES[weekdayOf(picked.date)]} ${shortDate(picked.date)}: ${picked.amount > 0 ? money(picked.amount, localCurrency) : 'sin gastos'}`
                : 'Toca un día para ver cuánto gastaste'}
            </Text>
          </View>
          {heat.noSpendDays > 0 && (
            <View style={styles.noSpendBadge}>
              <Text style={styles.noSpendText}>{heat.noSpendDays} {heat.noSpendDays === 1 ? 'día' : 'días'} sin gastos</Text>
            </View>
          )}
        </View>
        <View style={styles.chartSpacing}>
          <SpendingHeatmap weeks={heat.weeks} selected={picked?.date ?? null} onSelect={setPicked} />
        </View>
        <View style={styles.heatFooter}>
          <HeatLegend />
        </View>
      </GlassCard>

      <SectionTitle title="Cada cuánto gastas" subtitle="Días con gasto por semana, por categoría" />
      <GlassCard>
        {visibleFrequencies.map((f, i) => {
          const mostlyWeekend = f.weekendShare >= 0.7 && f.activeDays >= 4
          return (
            <TouchableOpacity
              key={f.key}
              style={[cardStyles.row, i > 0 && cardStyles.rowBorder]}
              onPress={() => onOpenCategory(f.key)}
              activeOpacity={0.7}
            >
              <CategoryIcon icon={f.icon} color={f.color} size={34} />
              <View style={styles.freqTexts}>
                <View style={styles.freqTop}>
                  <Text style={[cardStyles.name, styles.freqName]} numberOfLines={1}>{f.name}</Text>
                  {f.label && <Text style={[styles.freqLabel, { color: f.color }]} numberOfLines={1}>{f.label}</Text>}
                </View>
                <View style={styles.freqBottom}>
                  <FrequencyDots perWeek={f.perWeek} color={f.color} />
                  <Text style={cardStyles.note} numberOfLines={1}>
                    {!mostlyWeekend
                      ? `${f.activeDays} de ${f.windowDays} días`
                      : f.weekendShare >= 0.95
                        ? 'siempre el finde'
                        : `${Math.round(f.weekendShare * 10)} de cada 10, el finde`}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )
        })}
      </GlassCard>
      {span.days < MIN_DAYS_FOR_FREQUENCY && (
        <Text style={[cardStyles.note, styles.caption]}>Con menos de una semana todavía no se puede decir cada cuánto.</Text>
      )}

      {split && (
        <GlassCard style={styles.paddedCard}>
          <Text style={styles.cardTitle}>Quincenas</Text>
          <Text style={cardStyles.label}>
            {split.firstShare >= 0.5
              ? `El ${Math.round(split.firstShare * 100)}% de tu gasto del mes cae del 1 al 15`
              : `El ${Math.round((1 - split.firstShare) * 100)}% de tu gasto del mes cae del 16 a fin de mes`}
          </Text>
          <View style={styles.halfBar}>
            <LinearGradient colors={['#60a5fa', '#818cf8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: split.firstShare }} />
            <View style={{ flex: 1 - split.firstShare, backgroundColor: 'rgba(167,139,250,0.45)' }} />
          </View>
          <View style={styles.halfLabels}>
            <Text style={styles.splitLabel}>1–15 · <Text style={styles.splitValue}>{money(split.first, localCurrency)} al mes</Text></Text>
            <Text style={styles.splitLabel}>16–fin · <Text style={styles.splitValue}>{money(split.second, localCurrency)}</Text></Text>
          </View>
          {large.length > 0 && <Text style={cardStyles.note}>Sin los gastos grandes y aislados.</Text>}
        </GlassCard>
      )}

      {repeated.length > 0 && (
        <>
          <SectionTitle title="Lo que más se repite" subtitle="Mismo comercio o descripción en el período" />
          <GlassCard>
            {repeated.map((r, i) => (
              <View key={r.description} style={[cardStyles.row, i > 0 && cardStyles.rowBorder]}>
                <CategoryIcon icon={r.categoryIcon} color={r.categoryColor} size={34} />
                <View style={styles.freqTexts}>
                  <Text style={cardStyles.name} numberOfLines={1}>{r.description}</Text>
                  <View style={styles.repeatMeta}>
                    <Text style={cardStyles.note} numberOfLines={1}>
                      {r.categoryName}{r.min === r.max ? ` · siempre ${money(r.min, localCurrency)}` : ''}
                    </Text>
                    {r.fixedMonthly && (
                      <View style={styles.fixedBadge}>
                        <Text style={styles.fixedText}>fijo mensual</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={styles.repeatRight}>
                  <Text style={cardStyles.amount}>{money(r.total, localCurrency)}</Text>
                  <Text style={cardStyles.note}>{r.count} veces</Text>
                </View>
              </View>
            ))}
          </GlassCard>
        </>
      )}

      {fixed.length > 0 && (
        <>
          <SectionTitle
            title="Pagos fijos"
            subtitle={`Mismo monto todos los meses · ${money(fixed.reduce((s, g) => s + g.total / g.count, 0), localCurrency)} al mes`}
          />
          <GlassCard>
            {fixed.map((g, i) => (
              <View key={g.description} style={[cardStyles.row, i > 0 && cardStyles.rowBorder]}>
                <CategoryIcon icon={g.categoryIcon} color={g.categoryColor} size={34} />
                <View style={styles.freqTexts}>
                  <Text style={cardStyles.name} numberOfLines={1}>{g.description}</Text>
                  <Text style={cardStyles.note} numberOfLines={1}>{g.categoryName} · último {shortDate(g.lastDate)}</Text>
                </View>
                <View style={styles.repeatRight}>
                  <Text style={cardStyles.amount}>{money(g.total / g.count, localCurrency)}</Text>
                  <Text style={cardStyles.note}>al mes</Text>
                </View>
              </View>
            ))}
          </GlassCard>
          <Text style={[cardStyles.note, styles.caption]}>Detectados en los últimos 3 meses completos.</Text>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 64, gap: 12 },
  emptyText: { color: '#6b7280', fontSize: 14 },
  caption: { marginTop: -4, paddingHorizontal: 2 },
  weekCard: { gap: 12 },
  iconTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headline: { color: '#ffffff', fontSize: 19, fontWeight: '800', lineHeight: 25 },
  headlineAccent: { color: '#c4b5fd' },
  splitBars: { gap: 10 },
  splitItem: { gap: 5 },
  splitLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  splitLabel: { color: '#dbeafe', fontSize: 12 },
  splitValue: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  splitTrack: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  splitFill: { height: 10, borderRadius: 5 },
  weekNote: { color: '#9ca3af', fontSize: 11, lineHeight: 16 },
  paddedCard: { padding: 16, gap: 4 },
  cardTitle: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  accent: { color: '#c4b5fd', fontWeight: '700' },
  chartSpacing: { marginTop: 12 },
  heatHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  heatTitles: { flex: 1, gap: 2 },
  noSpendBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(74,222,128,0.12)' },
  noSpendText: { color: '#4ade80', fontSize: 11, fontWeight: '700' },
  heatFooter: { marginTop: 10, alignItems: 'flex-end' },
  freqTexts: { flex: 1, minWidth: 0, gap: 5 },
  freqTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 6 },
  freqName: { flexShrink: 1 },
  freqLabel: { fontSize: 12, fontWeight: '700' },
  freqBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  halfBar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2, marginTop: 10 },
  halfLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  repeatMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fixedBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999, backgroundColor: 'rgba(167,139,250,0.14)' },
  fixedText: { color: '#c4b5fd', fontSize: 10, fontWeight: '700' },
  repeatRight: { alignItems: 'flex-end', gap: 3 },
})
