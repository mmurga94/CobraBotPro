import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'

type Option<T extends string | number> = { value: T; label: string }

/** Selector de vistas (Resumen · Tendencias · Hábitos). */
export function SegmentedControl<T extends string>({ options, value, onChange }: {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map(option => {
        const active = option.value === value
        return (
          <TouchableOpacity
            key={option.value}
            style={styles.segment}
            onPress={() => onChange(option.value)}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            {active && (
              <LinearGradient
                colors={['rgba(96,165,250,0.22)', 'rgba(167,139,250,0.22)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[StyleSheet.absoluteFillObject, styles.segmentActive]}
              />
            )}
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{option.label}</Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

/** Pills de opciones (período, rango de meses). Con `stretch` reparten el ancho. */
export function ChipGroup<T extends string | number>({ options, value, onChange, stretch }: {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  stretch?: boolean
}) {
  return (
    <View style={styles.chips}>
      {options.map(option => {
        const active = option.value === value
        return (
          <TouchableOpacity
            key={String(option.value)}
            style={[styles.chip, stretch && styles.chipStretch, active && styles.chipActive]}
            onPress={() => onChange(option.value)}
            activeOpacity={0.8}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>{option.label}</Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  segment: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  segmentActive: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#a78bfa66',
  },
  segmentText: { color: '#9ca3af', fontSize: 13, fontWeight: '500' },
  segmentTextActive: { color: '#ffffff', fontWeight: '600' },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipStretch: { flex: 1, paddingHorizontal: 4 },
  chipActive: { borderColor: '#a78bfa66', backgroundColor: '#a78bfa1a' },
  chipText: { color: '#9ca3af', fontSize: 13, fontWeight: '500' },
  chipTextActive: { color: '#c4b5fd', fontWeight: '600' },
})
