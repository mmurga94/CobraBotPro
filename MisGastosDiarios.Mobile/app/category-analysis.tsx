import { useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { GradientIcon } from '@/components/GradientIcon'
import { cardStyles, GlassCard, HighlightCard, SectionTitle, Separator } from '@/features/analysis/components/AnalysisCards'
import { ChipGroup } from '@/features/analysis/components/Choices'
import { DeltaBadge } from '@/features/analysis/components/DeltaBadge'
import { DayStrip } from '@/features/analysis/components/HabitCharts'
import { MonthTrendCard } from '@/features/analysis/components/MonthTrendCard'
import { useCategoryAnalysis } from '@/features/analysis/hooks/useAnalysisRequest'
import { CategoryAnalysis } from '@/features/analysis/types'
import { money, withAlpha } from '@/features/analysis/utils/format'
import { capitalize, monthName, monthShort, monthTitle, shortDate, WEEKDAY_NAMES } from '@/features/analysis/utils/labels'
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'
import { ExpenseSuperCategory } from '@/features/expenses/api/expenseSuperCategoriesApi'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { useExpenseCategories } from '@/features/expenses/hooks/useExpenseCategories'
import { useExpenseSuperCategories } from '@/features/expenses/hooks/useExpenseSuperCategories'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

/** Encabezado mientras llega el análisis, con las categorías que ya están en caché. */
function cachedHeader(key: string, categories: ExpenseCategory[], superCategories: ExpenseSuperCategory[]) {
  if (key === 'none') return { name: 'Sin categoría', color: '#6b7280', icon: null }
  const found = key.startsWith('super:')
    ? superCategories.find(s => `super:${s.id}` === key)
    : categories.find(c => `cat:${c.id}` === key)
  return found ? { name: found.name, color: found.color, icon: found.icon } : null
}

/**
 * Análisis de una categoría, una super categoría ('super:<id>') o lo que no tiene categoría ('none'):
 * cuánto se gastó cada mes de los últimos 6 o 12, si fue más o menos que el anterior, y sus hábitos
 * (cada cuánto, ticket, día de la semana, dónde). Los números vienen calculados del backend.
 */
export default function CategoryAnalysisScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { key = 'none' } = useLocalSearchParams<{ key?: string }>()

  const { localCurrency } = useUserSettings()
  const { categories } = useExpenseCategories()
  const { superCategories } = useExpenseSuperCategories()
  const { data, error } = useCategoryAnalysis(key)
  const header = data ?? cachedHeader(key, categories, superCategories)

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
        {header && <CategoryIcon icon={header.icon} color={header.color} size={34} />}
        <View style={styles.headerTexts}>
          <Text style={styles.headerTitle} numberOfLines={1}>{header?.name}</Text>
          {data && <Text style={styles.headerSubtitle} numberOfLines={1}>{data.subtitle}</Text>}
        </View>
      </View>

      {data ? (
        <CategoryDetail analysis={data} localCurrency={localCurrency} bottomInset={insets.bottom} />
      ) : (
        <View style={styles.centered}>
          {error ? <Text style={styles.errorText}>{error}</Text> : <ActivityIndicator size="large" color="#a78bfa" />}
        </View>
      )}
    </LinearGradient>
  )
}

/** El análisis ya cargado; el rango de 6 o 12 meses se elige acá. */
function CategoryDetail({ analysis, localCurrency, bottomInset }: {
  analysis: CategoryAnalysis
  localCurrency: string
  bottomInset: number
}) {
  const router = useRouter()
  const [range, setRange] = useState<6 | 12>(6)

  const today = toLocalIsoDate(new Date())
  const { name, color, pace, habits } = analysis
  const selected = analysis.ranges.find(r => r.months === range) ?? analysis.ranges[0]
  const { week, priciestWeekday: priciest } = selected
  const lastComplete = selected.bars[selected.bars.length - 2]
  const maxValue = Math.max(1, ...selected.bars.map(b => b.total ?? 0))

  return (
    <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomInset + 24 }]}>
      <ChipGroup
        options={[{ value: 6, label: '6 meses' }, { value: 12, label: '12 meses' }]}
        value={range}
        onChange={setRange}
      />

      {selected.bars.every(b => !b.total) ? (
        <View style={styles.centered}>
          <Ionicons name="stats-chart-outline" size={48} color="#374151" />
          <Text style={styles.emptyText}>Sin gastos en {name} en los últimos {range} meses</Text>
        </View>
      ) : (
        <>
          <HighlightCard>
            <Text style={cardStyles.label}>Promedio mensual · últimos {range} meses</Text>
            <Text style={styles.bigAmount}>{selected.average != null ? money(selected.average, localCurrency) : '—'}</Text>
            <Separator />
            <View style={styles.statsRow}>
              {lastComplete && lastComplete.total != null && (
                <View style={styles.stat}>
                  <Text style={cardStyles.smallLabel}>{capitalize(monthName(lastComplete.month))}</Text>
                  <View style={styles.statLine}>
                    <Text style={cardStyles.statValue}>{money(lastComplete.total, localCurrency)}</Text>
                    <DeltaBadge change={lastComplete.change} />
                  </View>
                </View>
              )}
              <View style={styles.stat}>
                <Text style={cardStyles.smallLabel}>{capitalize(monthName(today))} · día {pace.day}</Text>
                <View style={styles.statLine}>
                  <Text style={cardStyles.statValue}>{money(pace.current, localCurrency)}</Text>
                  <DeltaBadge change={pace.change} isNew={pace.previous === 0 && pace.current > 0} />
                </View>
              </View>
            </View>
            <Text style={[cardStyles.note, styles.cardNote]}>
              Es el {Math.round(selected.share * 100)}% de todo lo que gastaste en estos meses
              {selected.rank > 0 ? `, tu ${selected.rank}.ª categoría más grande.` : '.'}
            </Text>
          </HighlightCard>

          <MonthTrendCard
            bars={selected.bars}
            average={selected.average}
            pace={pace}
            projection={analysis.projection}
            today={today}
            localCurrency={localCurrency}
            color={color}
          />

          <SectionTitle title="Mes a mes" />
          <GlassCard>
            {[...selected.bars].reverse().filter(bar => bar.total != null).map((bar, i) => (
              <View key={bar.month} style={[styles.monthRow, i > 0 && cardStyles.rowBorder]}>
                <View style={styles.monthTop}>
                  <Text style={styles.monthName}>{monthTitle(bar.month, today)}{bar.isCurrent ? ' · en curso' : ''}</Text>
                  <View style={styles.monthRight}>
                    {bar.isCurrent
                      ? <DeltaBadge change={pace.change} isNew={pace.previous === 0 && pace.current > 0} suffix={pace.change !== null ? `al día ${pace.day}` : undefined} />
                      : <DeltaBadge change={bar.change} />}
                    <Text style={styles.monthAmount}>{money(bar.total ?? 0, localCurrency)}</Text>
                  </View>
                </View>
                <View style={styles.monthTrack}>
                  <View style={[styles.monthFill, { width: `${((bar.total ?? 0) / maxValue) * 100}%`, backgroundColor: bar.isCurrent ? withAlpha(color, '88') : color }]} />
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
                  {habits.usesLastMonth ? `En ${monthName(habits.referenceMonth)}` : 'Este mes'}
                  {habits.label ? `: ${habits.label}` : habits.activeDays === 0 ? ': sin gastos' : ''}
                </Text>
                <Text style={cardStyles.label}>
                  {habits.activeDays} de {habits.windowDays} días
                  {habits.usesLastMonth
                    ? ` · este mes llevas ${habits.otherActiveDays} de ${habits.otherDays}`
                    : habits.otherLabel && lastComplete ? ` · en ${monthName(lastComplete.month)}: ${habits.otherLabel}` : ''}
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
                <Text style={cardStyles.statValue}>{habits.count > 0 ? money(habits.total / habits.count, localCurrency) : '—'}</Text>
                <Text style={styles.tileNote}>
                  {habits.count} {habits.count === 1 ? 'compra' : 'compras'} en {habits.usesLastMonth ? monthShort(habits.referenceMonth) : 'el mes'}
                </Text>
              </View>
              {week && priciest != null && (
                <View style={styles.statTile}>
                  <Text style={cardStyles.smallLabel}>Día que más gastas</Text>
                  <Text style={cardStyles.statValue}>{capitalize(WEEKDAY_NAMES[priciest])}</Text>
                  <Text style={styles.tileNote}>{money(week.perWeekday[priciest].average, localCurrency)} en promedio</Text>
                </View>
              )}
              {week && (
                <View style={styles.statTile}>
                  <Text style={cardStyles.smallLabel}>Entre semana</Text>
                  <Text style={cardStyles.statValue}>{money(week.weekdayAverage, localCurrency)} / día</Text>
                  <Text style={styles.tileNote}>lunes a viernes</Text>
                </View>
              )}
              {week && (
                <View style={styles.statTile}>
                  <Text style={cardStyles.smallLabel}>Fin de semana</Text>
                  <Text style={cardStyles.statValue}>{money(week.weekendAverage, localCurrency)} / día</Text>
                  <Text style={[styles.tileNote, styles.tileAccent]}>
                    {week.weekdayAverage > 0 && week.weekendAverage > 0
                      ? week.weekendAverage >= week.weekdayAverage
                        ? `${(week.weekendAverage / week.weekdayAverage).toFixed(1)}× más que entre semana`
                        : `${(week.weekdayAverage / week.weekendAverage).toFixed(1)}× menos que entre semana`
                      : 'sábado y domingo'}
                  </Text>
                </View>
              )}
            </View>
          </GlassCard>

          {selected.places.length > 0 && (
            <>
              <SectionTitle title="Dónde más gastas" subtitle={`Últimos ${range} meses`} />
              <GlassCard>
                {selected.places.map((p, i) => (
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

          {selected.biggest && (
            <GlassCard style={styles.biggestCard}>
              <View style={styles.biggestIcon}>
                <Ionicons name="trending-up" size={16} color="#fb923c" />
              </View>
              <View style={styles.placeTexts}>
                <Text style={cardStyles.smallLabel}>Tu gasto más grande en {range} meses</Text>
                <Text style={cardStyles.name} numberOfLines={1}>{selected.biggest.description} · {shortDate(selected.biggest.date)}</Text>
              </View>
              <Text style={cardStyles.amount}>{money(selected.biggest.amount, localCurrency)}</Text>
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
