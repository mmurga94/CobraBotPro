import { Ionicons } from '@expo/vector-icons'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GradientIcon } from '@/components/GradientIcon'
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
                  <GradientIcon name="checkmark" size={26} />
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
            <ActivityIndicator color="#a78bfa" size="large" />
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
            <TouchableOpacity style={styles.analyzeBtn} onPress={analyze} activeOpacity={0.85}>
              <Ionicons name="sparkles" size={20} color="#fff" />
              <Text style={styles.analyzeText}>Analizar ejemplo</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
      <TouchableOpacity style={styles.skipBtn} onPress={onNext} disabled={step === 'analyzing'} activeOpacity={0.7}>
        <Text style={styles.skipText}>Saltar</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  mockWrap: { width: '100%', alignItems: 'center', marginBottom: 32 },
  title: { color: '#ffffff', fontSize: 24, lineHeight: 30, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  subtitle: { color: '#9ca3af', fontSize: 15, lineHeight: 22, textAlign: 'center', marginBottom: 28 },
  analyzeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0A84FF',
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 22,
  },
  analyzeText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  analyzing: { alignItems: 'center', gap: 14 },
  analyzingText: { color: '#c4b5fd', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  skipBtn: { alignItems: 'center', justifyContent: 'center', minHeight: 44, marginBottom: 8 },
  skipText: { color: '#9ca3af', fontSize: 14 },
  resultHeader: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 12 },
  resultIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    backgroundColor: '#a78bfa14',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
})
