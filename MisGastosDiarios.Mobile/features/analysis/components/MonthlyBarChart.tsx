import { useId, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Svg, { Defs, Line, LinearGradient as SvgLinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { DELTA_COLORS } from './DeltaBadge'
import { percent, withAlpha } from '../utils/format'

export type ChartBar = {
  label: string
  /** null: el mes es anterior a los primeros registros (no es que no gastó). */
  value: number | null
  /** Contra el mes anterior; null si no hay con qué comparar. */
  change: number | null
  isCurrent?: boolean
  accessibilityLabel: string
}

type Props = {
  bars: ChartBar[]
  /** Cierre estimado del mes en curso: se dibuja punteado arriba de su barra. */
  projected?: number | null
  average?: number | null
  averageLabel?: string
  selectedIndex: number
  onSelect: (index: number) => void
  /** Color de la categoría; sin color, el azul/violeta de la app. */
  color?: string
  height?: number
}

const APP_PALETTE = { past: 'rgba(96,165,250,0.32)', selected: '#60a5fa', currentTop: '#a78bfa', currentBottom: '#60a5fa', ghost: '#a78bfa' }

/** Barra con las esquinas de arriba redondeadas. */
function barPath(x: number, y: number, w: number, h: number, r: number): string {
  const radius = Math.min(r, w / 2, h)
  return `M${x},${y + h} V${y + radius} Q${x},${y} ${x + radius},${y} H${x + w - radius} Q${x + w},${y} ${x + w},${y + radius} V${y + h} Z`
}

/** Gasto por mes: una barra por mes, el promedio punteado y, en el mes en curso, la proyección. Toca una barra para elegirla. */
export function MonthlyBarChart({ bars, projected, average, averageLabel, selectedIndex, onSelect, color, height = 160 }: Props) {
  const [width, setWidth] = useState(0)
  const gradientId = `currentBar${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const palette = color
    ? { past: withAlpha(color, '55'), selected: color, currentTop: color, currentBottom: withAlpha(color, 'aa'), ghost: color }
    : APP_PALETTE

  const top = Math.max(1, projected ?? 0, ...bars.map(b => b.value ?? 0)) * 1.12
  const yOf = (v: number) => height - (v / top) * height
  const columnWidth = width / Math.max(bars.length, 1)
  const barWidth = Math.min(28, columnWidth * 0.62)
  const showAverage = average != null && average > 0

  return (
    <View>
      <View style={{ height }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <Svg width={width} height={height}>
            <Defs>
              <SvgLinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={palette.currentTop} />
                <Stop offset="1" stopColor={palette.currentBottom} />
              </SvgLinearGradient>
            </Defs>
            {bars.map((bar, i) => {
              if (bar.value == null) return null
              const x = i * columnWidth + (columnWidth - barWidth) / 2
              const h = Math.max(2, height - yOf(bar.value))
              const y = height - h
              const selected = i === selectedIndex
              const ghost = bar.isCurrent && projected != null && projected > bar.value
              const fill = bar.isCurrent ? `url(#${gradientId})` : selected ? palette.selected : palette.past
              return (
                <Path
                  key={`bar-${i}`}
                  d={barPath(x, y, barWidth, h, ghost ? 0 : 6)}
                  fill={fill}
                  opacity={bar.isCurrent && !selected ? 0.75 : 1}
                />
              )
            })}
            {bars.map((bar, i) => {
              if (!bar.isCurrent || bar.value == null || projected == null || projected <= bar.value) return null
              const x = i * columnWidth + (columnWidth - barWidth) / 2
              const y = yOf(projected)
              return (
                <Rect
                  key={`ghost-${i}`}
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(0, yOf(bar.value) - y)}
                  rx={4}
                  fill={withAlpha(palette.ghost, '1a')}
                  stroke={withAlpha(palette.ghost, '99')}
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
              )
            })}
            {showAverage && (
              <Line
                x1={0}
                x2={width}
                y1={yOf(average!)}
                y2={yOf(average!)}
                stroke="rgba(156,163,175,0.6)"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            )}
          </Svg>
        )}
        {width > 0 && showAverage && averageLabel ? (
          <Text style={[styles.averageLabel, { top: Math.max(0, yOf(average!) - 16) }]}>{averageLabel}</Text>
        ) : null}
        <View style={styles.touchRow}>
          {bars.map((bar, i) => (
            <Pressable
              key={`touch-${i}`}
              style={styles.touchColumn}
              onPress={() => onSelect(i)}
              disabled={bar.value == null}
              accessibilityRole="button"
              accessibilityLabel={bar.accessibilityLabel}
              accessibilityState={{ selected: i === selectedIndex }}
            />
          ))}
        </View>
      </View>
      <View style={styles.labelsRow}>
        {bars.map((bar, i) => {
          const selected = i === selectedIndex
          const delta = bar.isCurrent
            ? { text: 'curso', color: '#a78bfa' }
            : bar.change === null
              ? { text: bar.value == null ? '—' : '', color: '#4b5563' }
              : Math.round(bar.change * 100) === 0
                ? { text: '0%', color: DELTA_COLORS.same.color }
                : { text: `${bar.change > 0 ? '+' : '−'}${percent(bar.change)}`, color: bar.change > 0 ? DELTA_COLORS.up.color : DELTA_COLORS.down.color }
          return (
            <View key={`label-${i}`} style={styles.labelColumn}>
              <Text style={[styles.label, selected && styles.labelSelected]}>{bar.label}</Text>
              <Text style={[styles.delta, { color: delta.color }]} numberOfLines={1}>{delta.text}</Text>
            </View>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  averageLabel: {
    position: 'absolute',
    right: 0,
    color: '#9ca3af',
    fontSize: 10,
    paddingHorizontal: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(7,23,52,0.85)',
    overflow: 'hidden',
  },
  touchRow: { ...StyleSheet.absoluteFillObject, flexDirection: 'row' },
  touchColumn: { flex: 1 },
  labelsRow: { flexDirection: 'row', marginTop: 6 },
  labelColumn: { flex: 1, alignItems: 'center', gap: 1 },
  label: { color: '#9ca3af', fontSize: 10, fontWeight: '500' },
  labelSelected: { color: '#ffffff', fontWeight: '700' },
  delta: { fontSize: 9, fontWeight: '700' },
})
