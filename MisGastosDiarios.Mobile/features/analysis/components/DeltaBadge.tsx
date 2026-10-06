import { StyleSheet, Text, View } from 'react-native'
import { percent } from '../utils/format'

// Más gasto en naranja y menos en verde, siempre con la flecha: el color solo no alcanza.
export const DELTA_COLORS = {
  up: { color: '#fb923c', bg: 'rgba(251,146,60,0.14)' },
  down: { color: '#4ade80', bg: 'rgba(74,222,128,0.12)' },
  same: { color: '#9ca3af', bg: 'rgba(156,163,175,0.14)' },
  fresh: { color: '#c4b5fd', bg: 'rgba(167,139,250,0.14)' },
}

export function deltaTone(change: number | null) {
  if (change === null || Math.round(change * 100) === 0) return DELTA_COLORS.same
  return change > 0 ? DELTA_COLORS.up : DELTA_COLORS.down
}

/** "↑ 12%", "↓ 5%", "= igual"; con `suffix`, p. ej. "↓ 5% vs sep". */
export function deltaText(change: number | null): string {
  if (change === null) return ''
  if (Math.round(change * 100) === 0) return '= igual'
  return `${change > 0 ? '↑' : '↓'} ${percent(change)}`
}

/**
 * Variación contra el período anterior. `isNew`: antes no había gasto y ahora sí (no hay porcentaje).
 * Sin variación ni `isNew` no muestra nada.
 */
export function DeltaBadge({ change, isNew, suffix, size = 'sm' }: {
  change: number | null
  isNew?: boolean
  suffix?: string
  size?: 'sm' | 'md'
}) {
  if (change === null && !isNew) return null
  const tone = isNew ? DELTA_COLORS.fresh : deltaTone(change)
  const text = isNew ? 'nuevo' : deltaText(change)
  return (
    <View style={[styles.badge, size === 'md' && styles.badgeMd, { backgroundColor: tone.bg }]}>
      <Text style={[styles.text, size === 'md' && styles.textMd, { color: tone.color }]} numberOfLines={1}>
        {suffix ? `${text} ${suffix}` : text}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999, alignSelf: 'flex-start' },
  badgeMd: { paddingHorizontal: 8, paddingVertical: 3 },
  text: { fontSize: 10, fontWeight: '700' },
  textMd: { fontSize: 11 },
})
