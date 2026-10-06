import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { cardStyles, GlassCard } from './AnalysisCards'
import { DeltaBadge } from './DeltaBadge'
import { MonthlyBarChart } from './MonthlyBarChart'
import { addMonths, change, monthShort, paceVsPreviousMonth } from '../utils/analytics'
import { compactMoney, money, percent, withAlpha } from '../utils/format'
import { buildMonthBars, defaultBarIndex, monthTitle } from '../utils/monthBars'

type Props = {
  chart: ReturnType<typeof buildMonthBars>
  /** Ritmo del mes en curso contra el anterior al mismo día. */
  pace: ReturnType<typeof paceVsPreviousMonth>
  projection: number | null
  today: string
  localCurrency: string
  /** Color de la categoría; sin color, el azul/violeta de la app. */
  color?: string
  height?: number
}

/**
 * Tarjeta del gasto mes a mes: arriba el mes elegido (cuánto, contra el anterior y contra el promedio,
 * o la proyección si es el mes en curso) y abajo las barras. Arranca en el último mes completo.
 */
export function MonthTrendCard({ chart, pace, projection, today, localCurrency, color, height = 160 }: Props) {
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null)

  const index = selectedMonth ? chart.months.indexOf(selectedMonth) : -1
  const selectedIndex = index >= 0 && chart.bars[index].value != null ? index : defaultBarIndex(chart.bars)
  const selected = chart.months[selectedIndex]
  const bar = chart.bars[selectedIndex]
  const value = bar.value ?? 0
  const isCurrent = selected === today.slice(0, 7)
  const vsAverage = !isCurrent && chart.average ? change(value, chart.average) : null

  const note = isCurrent
    ? projection != null ? `Proyección al cierre ~${money(projection, localCurrency)}` : 'Mes en curso'
    : vsAverage === null
      ? ' '
      : Math.round(vsAverage * 100) === 0
        ? 'Igual a tu promedio'
        : `${percent(vsAverage)} ${vsAverage > 0 ? 'sobre' : 'bajo'} tu promedio`

  return (
    <GlassCard style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerTexts}>
          <Text style={cardStyles.label}>{monthTitle(selected, today)}{isCurrent ? ' · en curso' : ''}</Text>
          <Text style={styles.amount}>{money(value, localCurrency)}</Text>
          <Text style={cardStyles.note}>{note}</Text>
        </View>
        {isCurrent ? (
          <DeltaBadge
            size="md"
            change={pace.change}
            isNew={pace.previous === 0 && pace.current > 0}
            suffix={pace.change !== null ? `vs ${monthShort(pace.previousMonth)} al día ${pace.day}` : undefined}
          />
        ) : (
          <DeltaBadge size="md" change={bar.change} suffix={`vs ${monthShort(addMonths(selected, -1))}`} />
        )}
      </View>
      <MonthlyBarChart
        bars={chart.bars}
        projected={projection}
        average={chart.average}
        averageLabel={chart.average != null ? `prom. ${compactMoney(chart.average, localCurrency)}` : undefined}
        selectedIndex={selectedIndex}
        onSelect={i => setSelectedMonth(chart.months[i])}
        color={color}
        height={height}
      />
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={styles.legendLine} />
          <Text style={styles.legendText}>promedio</Text>
        </View>
        {projection != null && (
          <View style={styles.legendItem}>
            <View style={[styles.legendGhost, color ? { borderColor: withAlpha(color, '99'), backgroundColor: withAlpha(color, '1a') } : null]} />
            <Text style={styles.legendText}>proyección del mes en curso</Text>
          </View>
        )}
      </View>
    </GlassCard>
  )
}

const styles = StyleSheet.create({
  card: { paddingTop: 16, paddingHorizontal: 12, paddingBottom: 12, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, paddingHorizontal: 4 },
  headerTexts: { flex: 1, gap: 2 },
  amount: { color: '#ffffff', fontSize: 22, fontWeight: '800' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingHorizontal: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendLine: { width: 14, height: 1, backgroundColor: 'rgba(156,163,175,0.8)' },
  legendGhost: { width: 10, height: 10, borderRadius: 3, borderWidth: 1, borderStyle: 'dashed', borderColor: '#a78bfa99', backgroundColor: 'rgba(167,139,250,0.10)' },
  legendText: { color: '#9ca3af', fontSize: 10 },
})
