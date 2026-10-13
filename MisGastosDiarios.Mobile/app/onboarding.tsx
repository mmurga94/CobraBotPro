import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { ReactNode, useState } from 'react'
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native'
import { CARD_BANKS, joinEs } from '@/constants/supportedSources'
import {
  BANKS,
  cardNote,
  CURRENCIES,
  GOALS,
  Option,
  PAINS,
  PainId,
  PAYMENTS,
  PaymentId,
  supportedSources,
  TODAY,
  usesCard,
} from '@/features/onboarding/answers'
import { OnboardingMonthPreview } from '@/features/onboarding/OnboardingMonthPreview'
import { OnboardingNotificationDemo } from '@/features/onboarding/OnboardingNotificationDemo'
import { OnboardingPhotoDemo } from '@/features/onboarding/OnboardingPhotoDemo'
import { OnboardingPlan } from '@/features/onboarding/OnboardingPlan'
import { AnswerNote, ChoiceRow, OnboardingScreen as Screen, PrimaryButton } from '@/features/onboarding/OnboardingUI'
import { ProgressDots } from '@/features/onboarding/ProgressDots'
import { onboardingStorage, OnboardingGoal } from '@/features/onboarding/onboardingStorage'

// Preguntas (todas de selección múltiple, salvo la moneda) → "Tu plan" → demo del aviso → demo de la
// foto → "Tu mes" → paywall. Las respuestas personalizan el plan, las demos y el paywall.
type Step =
  | 'welcome' | 'goals' | 'today' | 'pains' | 'payments' | 'bank' | 'currency'
  | 'plan' | 'notification' | 'photo' | 'month'

function toggle<T>(list: T[], id: T): T[] {
  return list.includes(id) ? list.filter(x => x !== id) : [...list, id]
}

export default function OnboardingScreen() {
  const router = useRouter()
  // Teléfonos bajos: la bienvenida achica la mascota y el título para que entre sin cortarse.
  const compact = useWindowDimensions().height < 700
  const [step, setStep] = useState<Step>('welcome')
  const [goals, setGoals] = useState<OnboardingGoal[]>([])
  const [today, setToday] = useState<string[]>([])
  const [pains, setPains] = useState<PainId[]>([])
  const [payments, setPayments] = useState<PaymentId[]>([])
  const [banks, setBanks] = useState<string[]>([])
  const [currency, setCurrency] = useState('PEN')

  // El banco solo se pregunta si paga con tarjeta.
  const asksBank = usesCard(payments)
  const sources = supportedSources(asksBank ? banks : [], payments)
  const progressSteps: Step[] = [
    'goals', 'today', 'pains', 'payments', ...(asksBank ? ['bank' as const] : []), 'currency',
    'notification', 'photo', 'month',
  ]
  const progress = <ProgressDots total={progressSteps.length} current={progressSteps.indexOf(step)} />

  async function handleGoalsContinue() {
    await onboardingStorage.setGoals(goals)
    setStep('today')
  }

  async function handleCurrencyContinue() {
    await onboardingStorage.setCurrency(currency)
    setStep('plan')
  }

  function finish() {
    router.replace('/paywall')
  }

  function question<T extends string>({ title, options, selected, onToggle, onContinue, subtitle, note }: {
    title: string
    options: Option<T>[]
    selected: T[]
    onToggle: (id: T) => void
    onContinue: () => void
    subtitle?: string
    note?: ReactNode
  }) {
    return (
      <Screen>
        <ScrollView style={styles.flex} contentContainerStyle={styles.body}>
          {progress}
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle ?? 'Elige todas las que quieras.'}</Text>
          <View style={styles.optionList}>
            {options.map(o => (
              <ChoiceRow key={o.id} multi label={o.label} selected={selected.includes(o.id)} onPress={() => onToggle(o.id)} />
            ))}
          </View>
          {note && <View style={styles.note}>{note}</View>}
        </ScrollView>
        <View style={styles.footer}>
          <PrimaryButton label="Continuar" onPress={onContinue} disabled={selected.length === 0} />
        </View>
      </Screen>
    )
  }

  // Demos y "Tu mes": de ejemplo, nada se guarda en la cuenta.
  if (step === 'notification' || step === 'photo' || step === 'month') {
    return (
      <Screen edges={['top', 'bottom']}>
        <View style={styles.demoProgress}>{progress}</View>
        {step === 'notification' && (
          <OnboardingNotificationDemo currency={currency} source={sources[0]} onNext={() => setStep('photo')} />
        )}
        {step === 'photo' && <OnboardingPhotoDemo currency={currency} onNext={() => setStep('month')} />}
        {step === 'month' && <OnboardingMonthPreview currency={currency} goals={goals} onNext={finish} />}
      </Screen>
    )
  }

  if (step === 'plan') {
    return (
      <Screen edges={['top', 'bottom']}>
        <OnboardingPlan
          goals={goals}
          pains={pains}
          payments={payments}
          sources={sources}
          onNext={() => setStep('notification')}
        />
      </Screen>
    )
  }

  if (step === 'goals') {
    return question({
      title: '¿Qué quieres lograr con Cerdito?',
      options: GOALS,
      selected: goals,
      onToggle: id => setGoals(prev => toggle(prev, id)),
      onContinue: handleGoalsContinue,
    })
  }

  if (step === 'today') {
    return question({
      title: '¿Cómo llevas tus gastos hoy?',
      options: TODAY,
      selected: today,
      onToggle: id => setToday(prev => toggle(prev, id)),
      onContinue: () => setStep('pains'),
      note: today.length > 0 && (
        <AnswerNote icon="sparkles" text="Con Cerdito no anotas: los consumos de tu banco te llegan solos." />
      ),
    })
  }

  if (step === 'pains') {
    return question({
      title: '¿Qué te pasa más seguido?',
      options: PAINS,
      selected: pains,
      onToggle: id => setPains(prev => toggle(prev, id)),
      onContinue: () => setStep('payments'),
    })
  }

  if (step === 'payments') {
    return question({
      title: '¿Cómo pagas normalmente?',
      options: PAYMENTS,
      selected: payments,
      onToggle: id => setPayments(prev => toggle(prev, id)),
      onContinue: () => setStep(asksBank ? 'bank' : 'currency'),
      note: (asksBank || payments.includes('yape') || payments.includes('plin')) && (
        <>
          {asksBank && <AnswerNote icon="shield-checkmark-outline" text={cardNote(payments)} />}
          {payments.includes('yape') && <AnswerNote icon="shield-checkmark-outline" text="Cerdito ya lee los avisos de Yape." />}
          {payments.includes('plin') && (
            <AnswerNote icon="shield-checkmark-outline" text="Cerdito ya lee los avisos de Plin desde Interbank." />
          )}
        </>
      ),
    })
  }

  if (step === 'bank') {
    const known = BANKS.filter(b => b.id !== 'other' && banks.includes(b.id)).map(b => b.label)
    return question({
      title: '¿De qué banco son tus tarjetas?',
      subtitle: 'Para ver si sus avisos te pueden llegar solos.',
      options: BANKS,
      selected: banks,
      onToggle: id => setBanks(prev => toggle(prev, id)),
      onContinue: () => setStep('currency'),
      note: banks.length > 0 && (
        <>
          {known.length > 0 && (
            <AnswerNote icon="shield-checkmark-outline" text={`Cerdito ya lee los avisos de ${joinEs(known)}.`} />
          )}
          {banks.includes('other') && (
            <AnswerNote
              icon="information-circle-outline"
              text={`De otros bancos todavía no: hoy leemos ${joinEs(CARD_BANKS.map(b => b.name))}. Igual anotas con una foto o a mano, en segundos.`}
            />
          )}
        </>
      ),
    })
  }

  if (step === 'currency') {
    return (
      <Screen>
        {/* flex: la lista se achica al alto que queda y hace scroll; sin esto empuja el botón fuera de la pantalla. */}
        <View style={[styles.body, styles.flex]}>
          {progress}
          <Text style={styles.title}>¿En qué moneda manejas tu plata?</Text>
          <Text style={styles.subtitle}>La usaremos para mostrar tus gastos. Puedes cambiarla después.</Text>
          <ScrollView style={styles.currencyList} contentContainerStyle={styles.currencyContent}>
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
          <PrimaryButton label="Continuar" onPress={handleCurrencyContinue} />
        </View>
      </Screen>
    )
  }

  // step === 'welcome': los avisos primero, con una push de ejemplo.
  return (
    <Screen edges={['bottom']}>
      <LinearGradient colors={['#052e16', '#111827']} style={styles.hero}>
        <Image
          source={require('../assets/images/mascot.png')}
          style={[styles.mascot, compact && styles.mascotCompact]}
          resizeMode="contain"
        />
        <Text style={[styles.heroTitle, compact && styles.heroTitleCompact]}>
          Anotar gastos es un fastidio. Cerdito lo hace por ti.
        </Text>
        <Text style={styles.heroSubtitle}>Pagas con tu tarjeta y al toque te llega el aviso, con el gasto ya ordenado.</Text>

        <View style={styles.push}>
          <View style={styles.pushHeader}>
            <Image source={require('../assets/images/mascot.png')} style={styles.pushIcon} resizeMode="cover" />
            <Text style={styles.pushApp}>Cerdito</Text>
            <Text style={styles.pushWhen}>· ahora</Text>
          </View>
          <Text style={styles.pushTitle}>Nuevo consumo</Text>
          <Text style={styles.pushBody}>S/ 25.40 en Rappi. Categoría automática: Restaurantes.</Text>
        </View>

        <View style={styles.featureList}>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}>
              <Ionicons name="camera-outline" size={19} color="#4ade80" />
            </View>
            <Text style={styles.featureText}>¿Efectivo? Foto del ticket o a mano en segundos</Text>
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}>
              <Ionicons name="wallet-outline" size={19} color="#4ade80" />
            </View>
            <Text style={styles.featureText}>Presupuesto y análisis: cuánto te queda y en qué se te va</Text>
          </View>
        </View>
      </LinearGradient>
      <View style={styles.footer}>
        <PrimaryButton label="Empezar" onPress={() => setStep('goals')} />
        <TouchableOpacity style={styles.loginLink} onPress={() => router.push('/login')} activeOpacity={0.7}>
          <Text style={styles.loginLinkText}>Ya tengo cuenta</Text>
        </TouchableOpacity>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  demoProgress: { paddingTop: 8 },
  body: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 16, alignItems: 'center' },

  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  mascot: { width: 165, height: 110, marginBottom: 14 },
  mascotCompact: { width: 105, height: 70, marginBottom: 8 },
  heroTitle: { color: '#f9fafb', fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: 10, letterSpacing: -0.5 },
  heroTitleCompact: { fontSize: 24 },
  heroSubtitle: { color: '#86efac', fontSize: 16, textAlign: 'center', lineHeight: 23, marginBottom: 20 },
  push: {
    width: '100%',
    borderRadius: 18,
    backgroundColor: '#f3f4f6',
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 8,
  },
  pushHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  pushIcon: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#16a34a' },
  pushApp: { color: '#374151', fontSize: 12, fontWeight: '600' },
  pushWhen: { color: '#4b5563', fontSize: 12 },
  pushTitle: { color: '#111827', fontSize: 14, fontWeight: '700' },
  pushBody: { color: '#1f2937', fontSize: 13, lineHeight: 18 },
  featureList: { width: '100%', marginTop: 22, gap: 12 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#16a34a26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1, color: '#e5e7eb', fontSize: 15, lineHeight: 21 },

  title: { color: '#f9fafb', fontSize: 24, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  subtitle: { color: '#9ca3af', fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  optionList: { width: '100%', gap: 12 },
  note: { width: '100%', marginTop: 16, gap: 10 },

  currencyList: { width: '100%', flexGrow: 0 },
  currencyContent: { paddingVertical: 8, gap: 10 },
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
  },
  currencyRowSelected: { borderColor: '#16a34a', backgroundColor: '#052e1666' },
  currencyCode: { color: '#9ca3af', fontSize: 15, fontWeight: '800', width: 48 },
  currencyCodeSelected: { color: '#4ade80' },
  currencyLabel: { color: '#d1d5db', fontSize: 15, flex: 1 },
  currencyLabelSelected: { color: '#f9fafb' },

  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
  loginLink: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  loginLinkText: { color: '#4ade80', fontSize: 14, fontWeight: '600' },
})
