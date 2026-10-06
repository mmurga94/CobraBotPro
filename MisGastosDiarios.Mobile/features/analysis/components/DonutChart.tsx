import { StyleSheet, Text, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'

export type DonutSlice = { name: string; color: string; value: number }

const SIZE = 150
const RADIUS = 58
const STROKE = 20
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const GAP = 2
const LEGEND_ITEMS = 4

/** Dona de reparto con el total al centro y la leyenda al costado (las 4 más grandes y el resto junto). */
export function DonutChart({ slices, centerTop, centerBottom }: { slices: DonutSlice[]; centerTop: string; centerBottom: string }) {
  const visible = slices.filter(s => s.value > 0)
  const total = visible.reduce((s, x) => s + x.value, 0)
  if (total <= 0) return null

  let rotation = -90
  const segments = visible.map(slice => {
    const share = slice.value / total
    const segment = {
      color: slice.color,
      dash: Math.max(0, share * CIRCUMFERENCE - GAP),
      rotation,
    }
    rotation += share * 360
    return segment
  })

  const legend = visible.slice(0, LEGEND_ITEMS).map(s => ({ name: s.name, color: s.color, share: s.value / total }))
  const rest = visible.slice(LEGEND_ITEMS)
  if (rest.length > 0) {
    legend.push({
      name: rest.length === 1 ? rest[0].name : `Otras ${rest.length}`,
      color: rest.length === 1 ? rest[0].color : '#6b7280',
      share: rest.reduce((s, x) => s + x.value, 0) / total,
    })
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.donut}>
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} strokeWidth={STROKE} stroke="rgba(255,255,255,0.06)" fill="none" />
          {segments.map((s, i) => (
            <Circle
              key={i}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              strokeWidth={STROKE}
              stroke={s.color}
              fill="none"
              strokeDasharray={`${s.dash} ${CIRCUMFERENCE}`}
              transform={`rotate(${s.rotation}, ${SIZE / 2}, ${SIZE / 2})`}
            />
          ))}
        </Svg>
        <View style={styles.center} pointerEvents="none">
          <Text style={styles.centerTop} numberOfLines={1}>{centerTop}</Text>
          <Text style={styles.centerBottom}>{centerBottom}</Text>
        </View>
      </View>
      <View style={styles.legend}>
        {legend.map(item => (
          <View key={item.name} style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={styles.legendName} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.legendShare}>{Math.round(item.share * 100)}%</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 4, paddingTop: 4 },
  donut: { width: SIZE, height: SIZE },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  centerTop: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  centerBottom: { color: '#9ca3af', fontSize: 10, marginTop: 2 },
  legend: { flex: 1, minWidth: 0, gap: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendName: { flex: 1, color: '#e5e7eb', fontSize: 12 },
  legendShare: { color: '#9ca3af', fontSize: 12 },
})
