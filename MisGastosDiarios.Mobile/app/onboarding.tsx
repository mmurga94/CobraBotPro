import { Ionicons } from '@expo/vector-icons'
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
import { GradientIcon } from '@/components/GradientIcon'
import { OnboardingMonthPreview } from '@/features/onboarding/OnboardingMonthPreview'
import { OnboardingNotificationDemo } from '@/features/onboarding/OnboardingNotificationDemo'
import { OnboardingPhotoDemo } from '@/features/onboarding/OnboardingPhotoDemo'
import { OnboardingScreen as Screen, PrimaryButton } from '@/features/onboarding/OnboardingUI'
import { ProgressDots } from '@/features/onboarding/ProgressDots'
import { onboardingStorage, OnboardingGoal } from '@/features/onboarding/onboardingStorage'

type Step = 'welcome' | 'goal' | 'currency' | 'photo' | 'notification' | 'month'

// Pasos con puntos de progreso, en orden.
const PROGRESS_STEPS: Step[] = ['goal', 'currency', 'photo', 'notification', 'month']

// Lo que hace Cerdito, en la bienvenida: en el orden de las demos.
const WELCOME_FEATURES: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'camera-outline', text: 'Una foto de tus movimientos o de un ticket, y listo' },
  { icon: 'notifications-outline', text: 'Te avisa de cada consumo de tu tarjeta' },
  { icon: 'wallet-outline', text: 'Presupuesto y análisis: cuánto te queda y en qué se te va' },
]

const GOALS: { id: OnboardingGoal; label: string }[] = [
  { id: 'track', label: 'Saber a dónde se me va la plata' },
  { id: 'month', label: 'Llegar a fin de mes sin sustos' },
  { id: 'save', label: 'Por fin empezar a ahorrar' },
]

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

  async function handleGoalContinue() {
    if (!goal) return
    await onboardingStorage.setGoal(goal)
    setStep('currency')
  }

  async function handleCurrencyContinue() {
    await onboardingStorage.setCurrency(currency)
    setStep('photo')
  }

  function finish() {
    router.replace('/paywall')
  }

  const progress = (
    <View style={step === 'goal' || step === 'currency' ? undefined : styles.demoProgress}>
      <ProgressDots total={PROGRESS_STEPS.length} current={PROGRESS_STEPS.indexOf(step)} />
    </View>
  )

  // Demos y "tu mes": de ejemplo, nada se guarda en la cuenta.
  if (step === 'photo' || step === 'notification' || step === 'month') {
    return (
      <Screen edges={['top', 'bottom']}>
        {progress}
        {step === 'photo' && <OnboardingPhotoDemo currency={currency} onNext={() => setStep('notification')} />}
        {step === 'notification' && <OnboardingNotificationDemo currency={currency} onNext={() => setStep('month')} />}
        {step === 'month' && <OnboardingMonthPreview currency={currency} goal={goal} onNext={finish} />}
      </Screen>
    )
  }

  if (step === 'goal') {
    return (
      <Screen>
        <View style={styles.body}>
          {progress}
          <Text style={styles.title}>¿Qué quieres que el cerdito te ayude a lograr?</Text>
          <Text style={styles.subtitle}>Lo usamos para mostrarte lo que más te sirve.</Text>
          <View style={styles.optionList}>
            {GOALS.map(g => {
              const selected = g.id === goal
              return (
                <TouchableOpacity
                  key={g.id}
                  style={[styles.option, styles.goalOption, selected && styles.optionSelected]}
                  onPress={() => setGoal(g.id)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.goalLabel, selected && styles.optionLabelSelected]}>{g.label}</Text>
                  {selected && (
                    <View style={styles.check}>
                      <Ionicons name="checkmark" size={13} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
        <View style={styles.footer}>
          <PrimaryButton label="Continuar" onPress={handleGoalContinue} disabled={!goal} />
        </View>
      </Screen>
    )
  }

  if (step === 'currency') {
    return (
      <Screen>
        <View style={styles.body}>
          {progress}
          <Text style={styles.title}>¿En qué moneda manejas tu plata?</Text>
          <Text style={styles.subtitle}>La usaremos para mostrar tus gastos. Puedes cambiarla después.</Text>
          <ScrollView style={styles.currencyList} contentContainerStyle={styles.currencyContent}>
            {CURRENCIES.map(c => {
              const selected = c.code === currency
              return (
                <TouchableOpacity
                  key={c.code}
                  style={[styles.option, styles.currencyOption, selected && styles.optionSelected]}
                  onPress={() => setCurrency(c.code)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.currencyCode, selected && styles.currencyCodeSelected]}>{c.code}</Text>
                  <Text style={[styles.currencyLabel, selected && styles.optionLabelSelected]}>{c.label}</Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>
        <View style={styles.footer}>
          <PrimaryButton label="Continuar" onPress={handleCurrencyContinue} />
        </View>
      </Screen>
    )
  }

  // step === 'welcome'
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <Image source={require('../assets/images/mascot.png')} style={styles.mascot} resizeMode="contain" />
        <Text style={styles.heroTitle}>Anotar gastos es un fastidio. Cerdito lo hace por ti.</Text>
        <Text style={styles.heroSubtitle}>
          Saca tus gastos de una foto, te avisa de cada consumo y te dice cuánto te queda.
        </Text>
        <View style={styles.featureList}>
          {WELCOME_FEATURES.map(f => (
            <View key={f.icon} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <GradientIcon name={f.icon} size={20} />
              </View>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.footer}>
        <PrimaryButton label="Empezar" onPress={() => setStep('goal')} />
        <TouchableOpacity style={styles.loginLink} onPress={() => router.push('/login')} activeOpacity={0.7}>
          <Text style={styles.loginLinkText}>Ya tengo cuenta</Text>
        </TouchableOpacity>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  demoProgress: { paddingTop: 8 },
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 32, alignItems: 'center' },

  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  mascot: { width: 210, height: 140, marginBottom: 16 },
  heroTitle: { color: '#ffffff', fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: 12, letterSpacing: -0.5 },
  heroSubtitle: { color: '#c4b5fd', fontSize: 16, textAlign: 'center', lineHeight: 24 },
  featureList: { width: '100%', marginTop: 28, gap: 14 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    backgroundColor: '#a78bfa14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1, color: '#e5e7eb', fontSize: 15, lineHeight: 21 },

  title: { color: '#ffffff', fontSize: 24, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  subtitle: { color: '#9ca3af', fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 20 },

  // Opciones como las del app: tarjeta translúcida; la elegida, en violeta.
  option: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.04)',
  },
  optionSelected: { borderColor: '#a78bfa66', backgroundColor: '#a78bfa1a' },
  optionLabelSelected: { color: '#ffffff' },

  optionList: { width: '100%', marginTop: 4, gap: 10 },
  goalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  goalLabel: { flex: 1, color: '#e5e7eb', fontSize: 16, fontWeight: '600' },
  check: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#a78bfa',
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
  },

  currencyList: { width: '100%', flexGrow: 0 },
  currencyContent: { paddingVertical: 8, gap: 8 },
  currencyOption: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12 },
  currencyCode: { color: '#9ca3af', fontSize: 15, fontWeight: '800', width: 48 },
  currencyCodeSelected: { color: '#c4b5fd' },
  currencyLabel: { color: '#e5e7eb', fontSize: 15, flex: 1 },

  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
  loginLink: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  loginLinkText: { color: '#c4b5fd', fontSize: 14, fontWeight: '600' },
})
