import { useMemo } from 'react'
import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { PendingExpenseSeed, PendingReview } from '@/features/pending/components/PendingReview'

function parseSeed(raw?: string): PendingExpenseSeed | undefined {
  if (!raw) return undefined
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}

/** Revisión de los consumos detectados en el correo, dentro de la app (p. ej. desde el banner de Gastos). */
export default function PendingScreen() {
  const router = useRouter()
  // Desde una notificación: el id del consumo (su card va primero) y el consumo completo (`seed`),
  // para mostrarlo sin esperar al servidor.
  const { id: focusId, seed: rawSeed } = useLocalSearchParams<{ id?: string; seed?: string }>()
  const seed = useMemo(() => parseSeed(rawSeed), [rawSeed])

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.flex}
    >
      <SafeAreaView style={styles.safeArea}>
        <PendingReview
          focusId={focusId}
          seed={seed}
          title="Consumos por revisar"
          onBack={() => router.back()}
          onFinish={() => router.back()}
        />
      </SafeAreaView>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: 'transparent' },
})
