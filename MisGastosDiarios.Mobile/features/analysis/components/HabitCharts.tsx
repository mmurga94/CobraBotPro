import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { HeatCell } from '../utils/analytics'
import { withAlpha } from '../utils/format'

const WEEKDAY_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/** Promedio por día de la semana; el día más caro, resaltado. */
export function WeekdayChart({ averages, format }: { averages: number[]; format: (amount: number) => string }) {
  const max = Math.max(0, ...averages)
  const BAR_HEIGHT = 104
  return (
    <View style={styles.weekWrap}>
      <View style={styles.weekBars}>
        {averages.map((value, i) => {
          const isMax = max > 0 && value === max
          const height = max > 0 ? Math.max(2, (value / max) * BAR_HEIGHT) : 2
          return (
            <View key={i} style={styles.weekColumn}>
              <Text style={[styles.weekValue, isMax && styles.weekValueMax]} numberOfLines={1}>{format(value)}</Text>
              {isMax ? (
                <LinearGradient colors={['#a78bfa', '#60a5fa']} style={[styles.weekBar, { height }]} />
              ) : (
                <View style={[styles.weekBar, { height, backgroundColor: i >= 5 ? 'rgba(167,139,250,0.45)' : 'rgba(96,165,250,0.35)' }]} />
              )}
            </View>
          )
        })}
      </View>
      <View style={styles.weekLabels}>
        {WEEKDAY_LETTERS.map((letter, i) => (
          <Text key={letter + i} style={[styles.weekLabel, i >= 5 && styles.weekLabelWeekend]}>{letter}</Text>
        ))}
      </View>
    </View>
  )
}

export const HEAT_COLORS = ['rgba(255,255,255,0.05)', 'rgba(96,165,250,0.25)', 'rgba(96,165,250,0.5)', 'rgba(129,140,248,0.75)', '#a78bfa']

/** Calendario de gasto: una columna por semana (lunes a domingo), más color = más gasto. */
export function SpendingHeatmap({ weeks, selected, onSelect }: {
  weeks: HeatCell[][]
  selected: string | null
  onSelect: (cell: HeatCell) => void
}) {
  const [width, setWidth] = useState(0)
  const GAP = 3
  const LABEL_WIDTH = 14
  const columns = Math.max(weeks.length, 1)
  const size = Math.max(8, Math.min(26, (width - LABEL_WIDTH - GAP * columns) / columns))

  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <View style={[styles.heatRow, { gap: GAP }]}>
          <View style={{ width: LABEL_WIDTH, gap: GAP }}>
            {WEEKDAY_LETTERS.map((letter, i) => (
              <Text key={letter + i} style={[styles.heatLetter, { height: size, lineHeight: size }]}>{letter}</Text>
            ))}
          </View>
          {weeks.map(week => (
            <View key={week[0].date} style={{ gap: GAP }}>
              {week.map(cell => (
                <Pressable
                  key={cell.date}
                  disabled={cell.level < 0}
                  onPress={() => onSelect(cell)}
                  hitSlop={2}
                  accessibilityLabel={cell.date}
                  style={[
                    { width: size, height: size, borderRadius: Math.min(4, size / 4) },
                    cell.level < 0
                      ? styles.heatOutside
                      : { backgroundColor: HEAT_COLORS[cell.level] },
                    cell.date === selected && styles.heatSelected,
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

export function HeatLegend() {
  return (
    <View style={styles.legend}>
      <Text style={styles.legendText}>menos</Text>
      {HEAT_COLORS.map(color => <View key={color} style={[styles.legendSwatch, { backgroundColor: color }]} />)}
      <Text style={styles.legendText}>más</Text>
    </View>
  )
}

/**
 * Días con gasto por semana, de 0 a 7 puntos (medio punto si es la mitad). Lo de menos de una vez por
 * semana igual marca medio punto: si no, "1 vez al mes" se vería como nunca.
 */
export function FrequencyDots({ perWeek, color }: { perWeek: number; color: string }) {
  return (
    <View style={styles.dots}>
      {Array.from({ length: 7 }, (_, k) => {
        const fill = perWeek - k
        const full = fill >= 0.75
        const half = !full && (fill >= 0.25 || (k === 0 && perWeek > 0))
        return (
          <View
            key={k}
            style={[
              styles.dot,
              { borderColor: full || half ? color : 'rgba(255,255,255,0.18)' },
              full && { backgroundColor: color },
              half && { backgroundColor: withAlpha(color, '77') },
            ]}
          />
        )
      })}
    </View>
  )
}

/** Mini barras por mes para las filas de categorías. El mes en curso va más tenue. */
export function Sparkline({ values, color, lastIsCurrent, barWidth, height = 28 }: {
  values: number[]
  color: string
  lastIsCurrent?: boolean
  barWidth: number
  height?: number
}) {
  const max = Math.max(0, ...values)
  return (
    <View style={[styles.spark, { height, gap: barWidth >= 5 ? 3 : 2 }]}>
      {values.map((value, i) => (
        <View
          key={i}
          style={{
            width: barWidth,
            height: max > 0 ? Math.max(2, (value / max) * height) : 2,
            borderRadius: 2,
            backgroundColor: lastIsCurrent && i === values.length - 1 ? withAlpha(color, '55') : color,
          }}
        />
      ))}
    </View>
  )
}

/** Tira de días de un mes: lleno si hubo gasto. Los fines de semana se marcan suave para ver el patrón. */
export function DayStrip({ days, color }: { days: { date: string; active: boolean; weekend: boolean }[]; color: string }) {
  return (
    <View style={styles.strip}>
      {days.map(day => (
        <View
          key={day.date}
          style={[
            styles.stripDay,
            day.active
              ? { backgroundColor: color, borderColor: color }
              : day.weekend
                ? styles.stripWeekend
                : styles.stripEmpty,
          ]}
        />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  weekWrap: { gap: 6 },
  weekBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 124 },
  weekColumn: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  weekValue: { color: '#9ca3af', fontSize: 10, fontWeight: '600' },
  weekValueMax: { color: '#ffffff' },
  weekBar: { width: '100%', borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  weekLabels: { flexDirection: 'row', gap: 8 },
  weekLabel: { flex: 1, textAlign: 'center', color: '#9ca3af', fontSize: 11, fontWeight: '600' },
  weekLabelWeekend: { color: '#c4b5fd' },
  heatRow: { flexDirection: 'row' },
  heatLetter: { color: '#6b7280', fontSize: 9 },
  heatOutside: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  heatSelected: { borderWidth: 1.5, borderColor: '#ffffff' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendText: { color: '#6b7280', fontSize: 10 },
  legendSwatch: { width: 10, height: 10, borderRadius: 3 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
  spark: { flexDirection: 'row', alignItems: 'flex-end' },
  strip: { flexDirection: 'row', gap: 2 },
  stripDay: { flex: 1, height: 16, borderRadius: 3, borderWidth: 1 },
  stripWeekend: { backgroundColor: 'rgba(167,139,250,0.10)', borderColor: 'rgba(167,139,250,0.30)' },
  stripEmpty: { backgroundColor: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.10)' },
})
