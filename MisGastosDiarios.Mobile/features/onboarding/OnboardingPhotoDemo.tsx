import { Ionicons } from '@expo/vector-icons'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { DEMO_CATEGORIES, DEMO_PHOTO_ITEMS } from './demoData'
import { MockStatement } from './MockStatement'
import { OnboardingExpenseList } from './OnboardingExpenseList'
import { DemoBadge, PrimaryButton } from './OnboardingUI'
import { OnboardingExpense } from './onboardingStorage'

// Demo de "importar desde foto", de ejemplo: una captura dibujada, un toque para "analizarla" y los
// gastos ya categorizados en la misma lista del tab Gastos. No usa la cámara, la IA ni el backend.

interface Props {
  currency: string
  onNext: () => void
}

export function OnboardingPhotoDemo({ currency, onNext }: Props) {
  const [step, setStep] = useState<'photo' | 'analyzing' | 'result'>('photo')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  const expenses = useMemo<OnboardingExpense[]>(() => {
    const date = toLocalIsoDate(new Date())
    return DEMO_PHOTO_ITEMS.map(item => ({
      description: item.description,
      amount: item.amount,
      date,
      currency,
      categoryLocalId: item.categoryId,
    }))
  }, [currency])

  function analyze() {
    setStep('analyzing')
    timer.current = setTimeout(() => setStep('result'), 1200)
  }

  if (step === 'result') {
    return (
      <View style={styles.flex}>
        <View style={styles.flex}>
          <OnboardingExpenseList
            expenses={expenses}
            categories={DEMO_CATEGORIES}
            localCurrency={currency}
            ListHeaderComponent={
              <View style={styles.resultHeader}>
                <View style={styles.resultIcon}>
                  <Ionicons name="checkmark" size={26} color="#fff" />
                </View>
                <Text style={styles.title}>{expenses.length} gastos listos, con su categoría</Text>
                <Text style={styles.subtitle}>Sin escribir nada. Así quedan en tu lista de gastos:</Text>
              </View>
            }
          />
        </View>
        <View style={styles.footer}>
          <PrimaryButton label="Continuar" onPress={onNext} />
        </View>
      </View>
    )
  }

  return (
    <View style={styles.flex}>
      <View style={styles.body}>
        {step === 'analyzing' ? (
          <View style={styles.analyzing}>
            <ActivityIndicator color="#4ade80" size="large" />
            <Text style={styles.analyzingText}>Cerdito está leyendo tus movimientos…</Text>
          </View>
        ) : (
          <>
            <View style={styles.mockWrap}>
              <MockStatement />
            </View>
            <DemoBadge />
            <Text style={styles.title}>Tómale foto a tus movimientos</Text>
            <Text style={styles.subtitle}>Esta es una captura de ejemplo. Toca Analizar y Cerdito saca cada gasto solo.</Text>
          </>
        )}
      </View>
      {/* Sin "Saltar": el botón verde de abajo es el que sigue, como en el resto del onboarding. */}
      <View style={styles.footer}>
        <PrimaryButton label="Analizar ejemplo" icon="sparkles" onPress={analyze} disabled={step === 'analyzing'} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  mockWrap: { width: '100%', alignItems: 'center', marginBottom: 32 },
  title: { color: '#f9fafb', fontSize: 24, lineHeight: 30, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  subtitle: { color: '#9ca3af', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  analyzing: { alignItems: 'center', gap: 14 },
  analyzingText: { color: '#86efac', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  resultHeader: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 12 },
  resultIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
})
