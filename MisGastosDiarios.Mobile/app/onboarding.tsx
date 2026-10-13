import { Ionicons } from '@expo/vector-icons'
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
import { OnboardingExpenseList } from '@/features/onboarding/OnboardingExpenseList'
import { DEMO_CATEGORIES, OnboardingNotificationDemo } from '@/features/onboarding/OnboardingNotificationDemo'
import { ProgressDots } from '@/features/onboarding/ProgressDots'
import { onboardingStorage, OnboardingExpense, OnboardingGoal } from '@/features/onboarding/onboardingStorage'

type Step = 'welcome' | 'goal' | 'currency' | 'demo' | 'done'

// Lo que hace Cerdito, en la bienvenida: primero los consumos que llegan solos, después lo demás.
const WELCOME_FEATURES: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'notifications-outline', text: 'Pagas con tu tarjeta y al toque te llega el aviso para guardarlo' },
  { icon: 'camera-outline', text: '¿Pagaste en efectivo? Foto del ticket o a mano en segundos' },
  { icon: 'chatbubble-ellipses-outline', text: 'Pregúntale si puedes gastar y te responde con tus números' },
]

const GOALS: { id: OnboardingGoal; label: string }[] = [
  { id: 'track', label: 'Saber a dónde se me va la plata' },
  { id: 'month', label: 'Llegar a fin de mes sin sustos' },
  { id: 'save', label: 'Por fin empezar a ahorrar' },
]

// Subtítulo de la pantalla final según la meta elegida al inicio.
const DONE_SUBTITLE: Record<OnboardingGoal, string> = {
  track: 'Así vas a ver, sin esfuerzo, en qué se te va la plata.',
  month: 'Así vas a saber cada día cuánto llevas gastado, sin sustos a fin de mes.',
  save: 'Así vas a ver dónde puedes recortar para empezar a ahorrar.',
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
  // Lo guardado en la demo de notificaciones: datos de ejemplo, NO se persisten a la cuenta.
  const [demoExpenses, setDemoExpenses] = useState<OnboardingExpense[]>([])
  const [duplicateAvoided, setDuplicateAvoided] = useState(false)

  async function handleGoalContinue() {
    if (!goal) return
    await onboardingStorage.setGoal(goal)
    setStep('currency')
  }

  async function handleCurrencyContinue() {
    await onboardingStorage.setCurrency(currency)
    setStep('demo')
  }

  function handleDemoComplete(expenses: OnboardingExpense[], avoided: boolean) {
    // Sin gastos guardados no hay nada que mostrar: directo al paywall.
    if (expenses.length === 0) {
      finish()
      return
    }
    setDemoExpenses(expenses)
    setDuplicateAvoided(avoided)
    setStep('done')
  }

  function finish() {
    router.replace('/paywall')
  }

  if (step === 'demo') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.demoProgress}>
          <ProgressDots total={3} current={2} />
        </View>
        <OnboardingNotificationDemo currency={currency} onComplete={handleDemoComplete} onSkip={finish} />
      </SafeAreaView>
    )
  }

  if (step === 'goal') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <ProgressDots total={3} current={0} />
          <Text style={styles.title}>¿Qué quieres que el cerdito te ayude a lograr?</Text>
          <Text style={styles.subtitle}>Lo usamos para mostrarte lo que más te sirve.</Text>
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
                  {selected && (
                    <View style={styles.goalCheck}>
                      <Ionicons name="checkmark" size={15} color="#fff" />
                    </View>
                  )}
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
          <ProgressDots total={3} current={1} />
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
          <TouchableOpacity style={styles.cta} onPress={handleCurrencyContinue} activeOpacity={0.85}>
            <Text style={styles.ctaText}>Continuar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  if (step === 'done') {
    const count = demoExpenses.length
    return (
      <LinearGradient colors={['#000614', '#071734']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.flex}>
        <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
          <View style={styles.flex}>
            <OnboardingExpenseList
              expenses={demoExpenses}
              categories={DEMO_CATEGORIES}
              localCurrency={currency}
              ListHeaderComponent={
                <View style={styles.doneHeader}>
                  <View style={styles.doneBadge}>
                    <Ionicons name="checkmark" size={26} color="#fff" />
                  </View>
                  <Text style={styles.doneTitle}>
                    Listo: {count} {count === 1 ? 'consumo anotado' : 'consumos anotados'} sin escribir nada.
                  </Text>
                  {goal && <Text style={styles.doneSubtitle}>{DONE_SUBTITLE[goal]}</Text>}
                  {duplicateAvoided && (
                    <View style={styles.doneNote}>
                      <Ionicons name="shield-checkmark-outline" size={16} color="#4ade80" />
                      <Text style={styles.doneNoteText}>Y el duplicado no se contó dos veces.</Text>
                    </View>
                  )}
                </View>
              }
              ListFooterComponent={
                <LinearGradient
                  colors={['#20458a', '#3a184c']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.realCard}
                >
                  <Text style={styles.realCardTitle}>CON TUS CONSUMOS DE VERDAD</Text>
                  <View style={styles.realRow}>
                    <Ionicons name="mail-outline" size={20} color="#c4b5fd" />
                    <Text style={styles.realText}>
                      Al entrar, conecta tu Outlook o tu Gmail (Menú › Sincronizar correo) y los consumos de tu
                      banco llegan solos.
                    </Text>
                  </View>
                  <View style={styles.realRow}>
                    <Ionicons name="camera-outline" size={20} color="#c4b5fd" />
                    <Text style={styles.realText}>¿Pagaste en efectivo? Foto del ticket o a mano en segundos.</Text>
                  </View>
                </LinearGradient>
              }
            />
          </View>
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cta} onPress={finish} activeOpacity={0.85}>
              <Text style={styles.ctaText}>Continuar</Text>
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
        <Text style={styles.heroSubtitle}>
          Te avisa de cada consumo, lo ordena solo y te dice en qué se te va la plata.
        </Text>
        <View style={styles.featureList}>
          {WELCOME_FEATURES.map(f => (
            <View key={f.icon} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Ionicons name={f.icon} size={20} color="#4ade80" />
              </View>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.cta} onPress={() => setStep('goal')} activeOpacity={0.85}>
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

  doneHeader: { paddingHorizontal: 8, paddingTop: 20, paddingBottom: 12, gap: 10 },
  doneBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: { color: '#f9fafb', fontSize: 24, fontWeight: '800', lineHeight: 31 },
  doneSubtitle: { color: '#86efac', fontSize: 15, fontWeight: '600', lineHeight: 22 },
  doneNote: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  doneNoteText: { color: '#d1d5db', fontSize: 14 },
  realCard: {
    marginTop: 20,
    padding: 16,
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#3730a366',
  },
  realCardTitle: { color: '#c4b5fd', fontSize: 13, fontWeight: '700', letterSpacing: 0.4 },
  realRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  realText: { flex: 1, color: '#e5e7eb', fontSize: 14, lineHeight: 20 },

  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  mascot: { width: 210, height: 140, marginBottom: 16 },
  heroTitle: { color: '#f9fafb', fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: 12, letterSpacing: -0.5 },
  heroSubtitle: { color: '#86efac', fontSize: 16, textAlign: 'center', lineHeight: 24 },
  featureList: { width: '100%', marginTop: 28, gap: 14 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#16a34a26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1, color: '#e5e7eb', fontSize: 15, lineHeight: 21 },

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

  goalList: { width: '100%', marginTop: 4 },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#374151',
    backgroundColor: '#1f2937',
    marginBottom: 12,
  },
  goalRowSelected: { borderColor: '#16a34a', backgroundColor: '#052e1666' },
  goalLabel: { flex: 1, color: '#d1d5db', fontSize: 16, fontWeight: '600' },
  goalLabelSelected: { color: '#f9fafb' },
  goalCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
  },

  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
  cta: { backgroundColor: '#16a34a', borderRadius: 16, paddingVertical: 17, alignItems: 'center' },
  ctaDisabled: { backgroundColor: '#374151' },
  ctaText: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.2 },
  loginLink: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  loginLinkText: { color: '#4ade80', fontSize: 14, fontWeight: '600' },
})
