import { Ionicons } from '@expo/vector-icons'
import { useEffect, useRef, useState } from 'react'
import {
  Animated,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ExpenseCardFields, ExpenseCardValue, cardStyles, currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { DEMO_CATEGORIES, DEMO_PUSH, demoCategoryName } from './demoData'
import { CoachBubble, DemoBadge, PrimaryButton } from './OnboardingUI'

// Demo de la notificación de un consumo, de ejemplo: no pide permisos ni manda nada al backend. Imita
// la push real (el texto que arma BankEmailIngestor) y sus botones: en Android trae Descartar ·
// Guardar · Editar; en iOS la push no tiene botones y al tocarla se abre la revisión, así que la demo
// hace lo mismo. La revisión es la misma tarjeta del app (ExpenseCardFields). Al resolverla, muestra
// lo que se ganó antes de seguir.

const IS_IOS = Platform.OS === 'ios'

const BENEFITS: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'flash', text: 'Llega apenas pagas' },
  { icon: 'pricetag-outline', text: 'Ya viene con su categoría' },
  { icon: 'copy-outline', text: 'Te avisa si ya lo tenías anotado' },
]

interface Props {
  currency: string
  /** El banco o billetera que eligió y cuyos avisos ya lee Cerdito (el primero), para nombrarlo. */
  source?: string
  onNext: () => void
}

function clockLabel(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function OnboardingNotificationDemo({ currency, source, onNext }: Props) {
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const compact = height < 760
  const [now] = useState(() => new Date())
  const [review, setReview] = useState<ExpenseCardValue>(() => ({
    description: DEMO_PUSH.description,
    amount: DEMO_PUSH.amount.toFixed(2),
    currency,
    date: toLocalIsoDate(now),
    categoryId: String(DEMO_PUSH.categoryId),
    detail: '',
  }))
  const [reviewOpen, setReviewOpen] = useState(false)
  const [result, setResult] = useState<{ title: string; saved: boolean } | null>(null)
  // La push "llega" un momento después de abrir la pantalla; mientras tanto no responde.
  const [ready, setReady] = useState(false)
  const arrival = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.timing(arrival, { toValue: 1, duration: 380, delay: 450, useNativeDriver: true }).start(() => setReady(true))
  }, [arrival])

  const amount = `${currencySymbol(currency)} ${DEMO_PUSH.amount.toFixed(2)}`
  const title = 'Nuevo consumo'
  const body = `${amount} en ${DEMO_PUSH.description}. Categoría automática: ${demoCategoryName(DEMO_PUSH.categoryId)}.`
  const heading = source === 'Yape' ? 'Yapeas y al toque te llega esto' : 'Pagas con tu tarjeta y al toque te llega esto'

  function resolve(save: boolean) {
    if (result) return
    setReviewOpen(false)
    const name = demoCategoryName(review.categoryId)
    const description = review.description.trim() || DEMO_PUSH.description
    setResult({
      title: save ? (name ? `${description} guardado en ${name}` : `${description} guardado`) : `${description} descartado`,
      saved: save,
    })
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, compact && styles.headerCompact]}>
        <DemoBadge />
        <Text style={styles.heading}>{heading}</Text>
        <Text style={styles.subheading}>Cerdito lee el aviso de {source ?? 'tu banco'} y lo anota por ti.</Text>
      </View>

      <ScrollView
        style={styles.lockScreen}
        contentContainerStyle={[styles.lockContent, compact && styles.lockContentCompact]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.clock, compact && styles.clockCompact]}>{clockLabel(now)}</Text>
        <Text style={styles.date}>
          {now.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}
        </Text>

        {result ? (
          <View style={styles.result}>
            <View style={[styles.resultIcon, !result.saved && styles.resultIconDiscarded]}>
              <Ionicons name={result.saved ? 'checkmark' : 'close'} size={28} color="#fff" />
            </View>
            <Text style={styles.resultTitle}>{result.title}</Text>
            <Text style={styles.resultSubtitle}>
              {IS_IOS ? 'Sin escribir nada.' : 'Sin abrir la app y sin escribir nada.'}
            </Text>
            <View style={styles.benefits}>
              {BENEFITS.map(b => (
                <View key={b.icon} style={styles.benefitRow}>
                  <View style={styles.benefitIcon}>
                    <Ionicons name={b.icon} size={18} color="#4ade80" />
                  </View>
                  <Text style={styles.benefitText}>{b.text}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <Animated.View
            pointerEvents={ready ? 'auto' : 'none'}
            style={[
              styles.pushWrap,
              {
                opacity: arrival,
                transform: [{ translateY: arrival.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }],
              },
            ]}
          >
            <Pressable
              style={[styles.push, IS_IOS && styles.pushCoach]}
              onPress={() => setReviewOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`${title}. ${body}`}
            >
              <View style={styles.pushHeader}>
                <Image source={require('../../assets/images/mascot.png')} style={styles.appIcon} resizeMode="cover" />
                <Text style={styles.appName}>Cerdito</Text>
                <Text style={styles.pushWhen}>· ahora</Text>
              </View>
              <Text style={styles.pushTitle}>{title}</Text>
              <Text style={styles.pushBody}>{body}</Text>
              {!IS_IOS && (
                <View style={styles.pushActions}>
                  <TouchableOpacity style={styles.pushAction} onPress={() => resolve(false)} activeOpacity={0.7}>
                    <Text style={styles.pushActionText}>Descartar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.pushAction, styles.pushActionCoach]} onPress={() => resolve(true)} activeOpacity={0.7}>
                    <Text style={styles.pushActionText}>Guardar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.pushAction} onPress={() => setReviewOpen(true)} activeOpacity={0.7}>
                    <Text style={styles.pushActionText}>Editar</Text>
                  </TouchableOpacity>
                </View>
              )}
            </Pressable>
            <View style={styles.coach}>
              <CoachBubble
                arrow="up"
                text={IS_IOS
                  ? 'Ya viene con su categoría. Tócala para revisarlo.'
                  : 'Ya viene con su categoría. Toca Guardar: se anota sin abrir la app.'}
              />
            </View>
          </Animated.View>
        )}
      </ScrollView>

      {result ? (
        <View style={styles.footer}>
          <PrimaryButton label="Continuar" onPress={onNext} />
        </View>
      ) : (
        <>
          <View style={styles.note}>
            <Ionicons name="mail-outline" size={18} color="#9ca3af" />
            <Text style={styles.noteText}>Con tu cuenta, conecta Outlook o Gmail y los consumos de tu banco llegan solos.</Text>
          </View>
          <TouchableOpacity style={styles.skipBtn} onPress={onNext} activeOpacity={0.7}>
            <Text style={styles.skipText}>Saltar</Text>
          </TouchableOpacity>
        </>
      )}

      <Modal
        visible={reviewOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setReviewOpen(false)}
      >
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setReviewOpen(false)} accessibilityLabel="Cerrar" />
          <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Revisa tu consumo</Text>
            <View style={[cardStyles.cardCurrent, styles.reviewCard]}>
              <ExpenseCardFields
                value={review}
                onChange={(field, value) => setReview(prev => ({ ...prev, [field]: value }))}
                onToggleCategory={categoryId => setReview(prev => ({ ...prev, categoryId }))}
                categories={DEMO_CATEGORIES}
                localCurrency={currency}
                fill={false}
              />
            </View>
            <View style={styles.sheetCoach}>
              <CoachBubble text={review.categoryId ? 'Ya tiene su categoría. Toca Guardar.' : 'Elige su categoría y guárdalo.'} />
            </View>
            <View style={styles.reviewActions}>
              <View style={styles.reviewItem}>
                <TouchableOpacity
                  style={[styles.reviewBtn, styles.discardBtn]}
                  onPress={() => resolve(false)}
                  activeOpacity={0.7}
                  accessibilityLabel="Descartar"
                >
                  <Ionicons name="close" size={26} color="#ef4444" />
                </TouchableOpacity>
                <Text style={styles.reviewLabel}>Descartar</Text>
              </View>
              <View style={styles.reviewItem}>
                <TouchableOpacity
                  style={[styles.reviewBtn, styles.saveBtn]}
                  onPress={() => resolve(true)}
                  activeOpacity={0.7}
                  accessibilityLabel="Guardar"
                >
                  <Ionicons name="checkmark" size={26} color="#10b981" />
                </TouchableOpacity>
                <Text style={styles.reviewLabel}>Guardar</Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: { alignItems: 'center', paddingHorizontal: 28, paddingBottom: 20 },
  headerCompact: { paddingBottom: 12 },
  heading: { color: '#f9fafb', fontSize: 24, lineHeight: 30, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  subheading: { color: '#9ca3af', fontSize: 15, lineHeight: 22, textAlign: 'center' },

  lockScreen: {
    flex: 1,
    marginHorizontal: 16,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#1f2937',
    backgroundColor: '#030712',
  },
  lockContent: { alignItems: 'center', paddingTop: 28, paddingHorizontal: 12, paddingBottom: 16 },
  lockContentCompact: { paddingTop: 16 },
  clock: { color: '#f9fafb', fontSize: 60, lineHeight: 66, fontWeight: '300', letterSpacing: -1 },
  clockCompact: { fontSize: 44, lineHeight: 50 },
  date: { color: '#d1d5db', fontSize: 14, marginBottom: 20 },

  result: { width: '100%', alignItems: 'center', paddingHorizontal: 4 },
  resultIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  resultIconDiscarded: { backgroundColor: '#4b5563' },
  resultTitle: { color: '#f9fafb', fontSize: 20, lineHeight: 26, fontWeight: '800', textAlign: 'center' },
  resultSubtitle: { color: '#86efac', fontSize: 14, marginTop: 4, marginBottom: 20, textAlign: 'center' },
  benefits: { width: '100%', gap: 12 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  benefitIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#16a34a26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: { flex: 1, color: '#e5e7eb', fontSize: 15 },

  pushWrap: { width: '100%' },
  push: { width: '100%', borderRadius: 20, backgroundColor: '#f3f4f6', padding: 14, paddingBottom: IS_IOS ? 14 : 6 },
  pushCoach: { borderWidth: 3, borderColor: '#16a34a' },
  pushHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  appIcon: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#16a34a' },
  appName: { color: '#374151', fontSize: 12, fontWeight: '600' },
  pushWhen: { color: '#4b5563', fontSize: 12 },
  pushTitle: { color: '#111827', fontSize: 15, fontWeight: '700', marginBottom: 2 },
  pushBody: { color: '#1f2937', fontSize: 14, lineHeight: 20 },
  pushActions: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 10,
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#9ca3af',
  },
  pushAction: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pushActionCoach: { borderWidth: 2, borderColor: '#16a34a', backgroundColor: '#16a34a1f' },
  pushActionText: { color: '#15803d', fontSize: 14, fontWeight: '700' },
  coach: { marginTop: 6 },

  note: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 24, paddingTop: 14 },
  noteText: { flex: 1, color: '#9ca3af', fontSize: 13, lineHeight: 18 },
  skipBtn: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  skipText: { color: '#9ca3af', fontSize: 14 },
  footer: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 16 },

  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: '#1f2937',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#4b5563', marginBottom: 12 },
  sheetTitle: { color: '#f9fafb', fontSize: 18, fontWeight: '700', marginHorizontal: 4, marginBottom: 12 },
  reviewCard: { marginHorizontal: 2 },
  sheetCoach: { marginTop: 12 },
  reviewActions: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 32, paddingTop: 14 },
  reviewItem: { alignItems: 'center', gap: 4 },
  reviewBtn: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  discardBtn: { backgroundColor: '#ef444422', borderColor: '#ef4444' },
  saveBtn: { backgroundColor: '#10b98122', borderColor: '#10b981' },
  reviewLabel: { color: '#94a3b8', fontSize: 11, fontWeight: '600' },
})
