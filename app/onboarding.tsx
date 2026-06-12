import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'
import { OnboardingExpenseList } from '@/features/onboarding/OnboardingExpenseList'
import { OnboardingPhotoDemo } from '@/features/onboarding/OnboardingPhotoDemo'
import { ProgressDots } from '@/features/onboarding/ProgressDots'
import { onboardingStorage, OnboardingExpense, OnboardingGoal } from '@/features/onboarding/onboardingStorage'
import { AbVariant, DEFAULT_VARIANT, ensureVariant, reportViewed } from '@/features/onboarding/abExperiment'

type Step = 'welcome' | 'goal' | 'currency' | 'guidedDemo' | 'demo' | 'done'

const GOALS: { id: OnboardingGoal; label: string }[] = [
  { id: 'track', label: 'Saber a dónde se me va la plata' },
  { id: 'month', label: 'Llegar a fin de mes sin sustos' },
  { id: 'save', label: 'Por fin empezar a ahorrar' },
]

// Subtítulo de la pantalla final según la meta elegida al inicio.
const DONE_SUBTITLE: Record<OnboardingGoal, string> = {
  track: 'Ahí está, claro como el agua: en qué se te va cada sol.',
  month: 'Listo. Ya sabes exactamente cuánto llevas gastado.',
  save: 'Ahora que lo ves todo, sabes dónde puedes empezar a ahorrar.',
}

const CURRENCIES: { code: string; label: string }[] = [
  { code: 'PEN', label: 'Sol peruano' },
  { code: 'USD', label: 'Dólar' },
  { code: 'MXN', label: 'Peso mexicano' },
  { code: 'COP', label: 'Peso colombiano' },
  { code: 'ARS', label: 'Peso argentino' },
  { code: 'CLP', label: 'Peso chileno' },
  { code: 'BOB', label: 'Boliviano' },
  { code: 'UYU', label: 'Peso uruguayo' },
  { code: 'PYG', label: 'Guaraní' },
  { code: 'GTQ', label: 'Quetzal' },
  { code: 'EUR', label: 'Euro' },
]

export default function OnboardingScreen() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('welcome')
  const [currency, setCurrency] = useState('PEN')
  const [goal, setGoal] = useState<OnboardingGoal | null>(null)
  const [savedExpenses, setSavedExpenses] = useState<OnboardingExpense[]>([])
  const [savedCategories, setSavedCategories] = useState<ExpenseCategory[]>([])
  // Variante del A/B test (a = con demo real, b = sin demo real). Se asigna al pulsar "Empezar".
  const [variant, setVariant] = useState<AbVariant>(DEFAULT_VARIANT)

  // Entrada al funnel. Navega de inmediato (la pantalla welcome se desmonta, así un segundo tap
  // no re-dispara nada), asigna la variante por la vía local rápida y reporta "viewed" en
  // background (best-effort, single-flight: un solo POST aunque se llame varias veces).
  function handleStart() {
    setStep('goal')
    ensureVariant().then(setVariant)
    reportViewed()
  }

  // Fin de la demo guiada. En variante 'a' sigue a la demo real; en 'b' va directo al 'done'
  // mostrando los gastos de la demo guiada (datos de ejemplo: NO se persisten a la cuenta).
  async function handleGuidedComplete(expenses: OnboardingExpense[], categories: ExpenseCategory[]) {
    if (variant === 'b') {
      await onboardingStorage.setCurrency(currency)
      if (expenses.length === 0) {
        finish()
        return
      }
      setSavedExpenses(expenses)
      setSavedCategories(categories)
      setStep('done')
      return
    }
    setStep('demo')
  }

  async function handleGoalContinue() {
    if (!goal) return
    await onboardingStorage.setGoal(goal)
    setStep('currency')
  }

  async function handleDemoComplete(expenses: OnboardingExpense[], categories: ExpenseCategory[]) {
    await onboardingStorage.setExpenses(expenses)
    await onboardingStorage.setCategories(categories)
    await onboardingStorage.setCurrency(currency)
    // Sin gastos guardados no hay nada que mostrar: directo al paywall.
    if (expenses.length === 0) {
      finish()
      return
    }
    setSavedExpenses(expenses)
    setSavedCategories(categories)
    setStep('done')
  }

  async function handleDemoSkip() {
    await onboardingStorage.setCurrency(currency)
    finish()
  }

  function finish() {
    router.replace('/paywall')
  }

  if (step === 'guidedDemo') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.demoProgress}>
          <ProgressDots total={4} current={2} />
        </View>
        <OnboardingPhotoDemo
          key="guided"
          guided
          currency={currency}
          onComplete={handleGuidedComplete}
          onSkip={handleDemoSkip}
        />
      </SafeAreaView>
    )
  }

  if (step === 'demo') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.demoProgress}>
          <ProgressDots total={4} current={3} />
        </View>
        <OnboardingPhotoDemo
          key="real"
          currency={currency}
          onComplete={handleDemoComplete}
          onSkip={handleDemoSkip}
        />
      </SafeAreaView>
    )
  }

  if (step === 'goal') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <ProgressDots total={4} current={0} />
          <Text style={styles.title}>¿Qué quieres que el cerdito te ayude a lograr?</Text>
          <View style={styles.goalList}>
            {GOALS.map(g => {
              const selected = g.id === goal
              return (
                <TouchableOpacity
                  key={g.id}
                  style={[styles.goalRow, selected && styles.goalRowSelected]}
                  onPress={() => setGoal(g.id)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.goalLabel, selected && styles.goalLabelSelected]}>{g.label}</Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.cta, !goal && styles.ctaDisabled]}
            onPress={handleGoalContinue}
            disabled={!goal}
            activeOpacity={0.85}
          >
            <Text style={styles.ctaText}>Continuar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  if (step === 'currency') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <ProgressDots total={4} current={1} />
          <Text style={styles.title}>¿En qué moneda manejas tu plata?</Text>
          <Text style={styles.subtitle}>La usaremos para mostrar tus gastos. Puedes cambiarla después.</Text>
          <ScrollView style={styles.currencyList} contentContainerStyle={{ paddingVertical: 8 }}>
            {CURRENCIES.map(c => {
              const selected = c.code === currency
              return (
                <TouchableOpacity
                  key={c.code}
                  style={[styles.currencyRow, selected && styles.currencyRowSelected]}
                  onPress={() => setCurrency(c.code)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.currencyCode, selected && styles.currencyCodeSelected]}>{c.code}</Text>
                  <Text style={[styles.currencyLabel, selected && styles.currencyLabelSelected]}>{c.label}</Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>
        <View style={styles.footer}>
          <TouchableOpacity style={styles.cta} onPress={() => setStep('guidedDemo')} activeOpacity={0.85}>
            <Text style={styles.ctaText}>Continuar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  if (step === 'done') {
    return (
      <LinearGradient colors={['#000614', '#071734']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.flex}>
        <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
          <View style={styles.flex}>
            <OnboardingExpenseList
              expenses={savedExpenses}
              categories={savedCategories}
              localCurrency={currency}
              ListHeaderComponent={
                <View style={styles.doneHeader}>
                  <Text style={styles.doneTitle}>
                    🎉 {savedExpenses.length} gastos ordenados en 30 segundos. A mano te habrían tomado{' '}
                    {Math.max(1, Math.round(savedExpenses.length * 0.7))} minutos.
                  </Text>
                  {goal && <Text style={styles.doneSubtitle}>{DONE_SUBTITLE[goal]}</Text>}
                </View>
              }
            />
          </View>
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cta} onPress={finish} activeOpacity={0.85}>
              <Text style={styles.ctaText}>Empezar</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>
    )
  }

  // step === 'welcome'
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <LinearGradient colors={['#052e16', '#111827']} style={styles.hero}>
        <Image source={require('../assets/images/mascot.png')} style={styles.mascot} resizeMode="contain" />
        <Text style={styles.heroTitle}>Anotar gastos es un fastidio. Cerdito lo hace por ti.</Text>
        <Text style={styles.heroSubtitle}>Tómale foto a tus movimientos y deja que Cerdito ordene todo.</Text>
      </LinearGradient>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.cta} onPress={handleStart} activeOpacity={0.85}>
          <Text style={styles.ctaText}>Empezar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.loginLink} onPress={() => router.push('/login')} activeOpacity={0.7}>
          <Text style={styles.loginLinkText}>Ya tengo cuenta</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#111827' },
  flex: { flex: 1 },
  demoProgress: { paddingTop: 8 },
  body: { flex: 1, paddingHorizontal: 28, paddingTop: 32, alignItems: 'center' },

  doneHeader: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8 },
  doneTitle: { color: '#f9fafb', fontSize: 22, fontWeight: '800', lineHeight: 30, marginBottom: 10 },
  doneSubtitle: { color: '#86efac', fontSize: 15, fontWeight: '600', lineHeight: 22 },

  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  mascot: { width: 200, height: 170, marginBottom: 16 },
  heroTitle: { color: '#f9fafb', fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: 12, letterSpacing: -0.5 },
  heroSubtitle: { color: '#86efac', fontSize: 16, textAlign: 'center', lineHeight: 24 },

  title: { color: '#f9fafb', fontSize: 24, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  subtitle: { color: '#9ca3af', fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 20 },

  currencyList: { width: '100%', flexGrow: 0 },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#374151',
    backgroundColor: '#1f2937',
    marginBottom: 10,
  },
  currencyRowSelected: { borderColor: '#16a34a', backgroundColor: '#052e1666' },
  currencyCode: { color: '#9ca3af', fontSize: 15, fontWeight: '800', width: 48 },
  currencyCodeSelected: { color: '#4ade80' },
  currencyLabel: { color: '#d1d5db', fontSize: 15, flex: 1 },
  currencyLabelSelected: { color: '#f9fafb' },

  goalList: { width: '100%', marginTop: 8 },
  goalRow: {
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#374151',
    backgroundColor: '#1f2937',
    marginBottom: 12,
  },
  goalRowSelected: { borderColor: '#16a34a', backgroundColor: '#052e1666' },
  goalLabel: { color: '#d1d5db', fontSize: 16, fontWeight: '600' },
  goalLabelSelected: { color: '#f9fafb' },

  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
  cta: { backgroundColor: '#16a34a', borderRadius: 16, paddingVertical: 17, alignItems: 'center' },
  ctaDisabled: { backgroundColor: '#374151' },
  ctaText: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.2 },
  loginLink: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  loginLinkText: { color: '#4ade80', fontSize: 14, fontWeight: '600' },
})
