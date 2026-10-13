import { StyleSheet, View } from 'react-native'

// Indicador de progreso de los pasos del onboarding (meta, moneda, demos y tu mes).
// `current` es el índice (0-based) del paso activo.
export function ProgressDots({ total, current }: { total: number; current: number }) {
  return (
    <View style={styles.row}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[styles.seg, i === current ? styles.segActive : i < current ? styles.segDone : styles.segIdle]}
        />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 24 },
  seg: { height: 6, borderRadius: 3 },
  segActive: { width: 26, backgroundColor: '#a78bfa' },
  segDone: { width: 8, backgroundColor: '#a78bfa' },
  segIdle: { width: 8, backgroundColor: 'rgba(255,255,255,0.15)' },
})
