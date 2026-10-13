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
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { OnboardingExpense } from './onboardingStorage'

// Demo de las notificaciones de consumos para el onboarding. Es de ejemplo: no pide permisos, no
// manda nada al backend ni a la IA, y lo que se guarda no pasa a la cuenta. Imita la push real
// (mismos textos que arma BankEmailIngestor) y sus botones: en Android la notificación trae
// Descartar · Guardar · Editar (o Asignar categoría); en iOS la push no tiene botones y al tocarla
// se abre la revisión, así que la demo hace lo mismo.

// Ids sintéticos (negativos), como las categorías locales del onboarding.
export const DEMO_CATEGORIES: ExpenseCategory[] = [
  { id: -1, name: 'Transporte', color: '#60a5fa', icon: 'car' },
  { id: -2, name: 'Restaurantes', color: '#fb923c', icon: 'restaurant' },
  { id: -3, name: 'Supermercado', color: '#4ade80', icon: 'cart' },
]

type DemoKind = 'auto' | 'uncategorized' | 'duplicate'

type DemoPush = {
  kind: DemoKind
  description: string
  amount: number
  // Categoría automática; null = consumo nuevo, sin categoría.
  categoryId: number | null
  time: string
  heading: string
  subheading: string
}

const DEMO_PUSHES: DemoPush[] = [
  {
    kind: 'auto',
    description: 'Starbucks',
    amount: 18.5,
    categoryId: -2,
    time: '21:47',
    heading: 'Pagaste con tu tarjeta. Mira lo que pasa.',
    subheading: 'Cerdito lee el aviso de tu banco y te manda esto:',
  },
  {
    kind: 'uncategorized',
    description: 'Uber',
    amount: 12.9,
    categoryId: null,
    time: '21:52',
    heading: 'Ahora pides un Uber.',
    subheading: 'Este lugar es nuevo para Cerdito.',
  },
  {
    kind: 'duplicate',
    description: 'Plaza Vea',
    amount: 64.3,
    categoryId: -3,
    time: '22:05',
    heading: '¿Y si ya lo habías anotado?',
    subheading: 'Cerdito lo compara con lo que ya tienes.',
  },
]

const IS_IOS = Platform.OS === 'ios'

interface Props {
  currency: string
  // `duplicateAvoided`: descartó el posible duplicado.
  onComplete: (expenses: OnboardingExpense[], duplicateAvoided: boolean) => void
  onSkip: () => void
}

function categoryName(id: number | null): string | undefined {
  return DEMO_CATEGORIES.find(c => c.id === id)?.name
}

function yesterdayLabel(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

// Título y texto de la push, como los arma el backend.
function pushText(push: DemoPush, amount: string): { title: string; body: string } {
  if (push.kind === 'duplicate') {
    return {
      title: 'Posible duplicado',
      body: `${amount} en ${push.description}. Ya tienes ${amount} en ${push.description} el ${yesterdayLabel()}.`,
    }
  }
  if (push.kind === 'uncategorized') {
    return { title: 'Nuevo consumo', body: `${amount} en ${push.description}. Asígnale una categoría.` }
  }
  return {
    title: 'Nuevo consumo',
    body: `${amount} en ${push.description}. Categoría automática: ${categoryName(push.categoryId)}.`,
  }
}

function coachText(kind: DemoKind): string {
  if (kind === 'duplicate') {
    return IS_IOS
      ? 'Este ya lo anotaste ayer. Tócala y descártalo.'
      : 'Este ya lo anotaste ayer. Toca Descartar y no se cuenta dos veces.'
  }
  if (kind === 'uncategorized') {
    return IS_IOS
      ? 'Tócala y elige su categoría. La próxima vez llega con ella.'
      : 'Elige su categoría una vez y la próxima vez llega con ella.'
  }
  return IS_IOS
    ? 'Ya viene con su categoría. Tócala para revisarlo.'
    : 'Ya viene con su categoría. Toca Guardar: se anota sin abrir la app.'
}

export function OnboardingNotificationDemo({ currency, onComplete, onSkip }: Props) {
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const compact = height < 760
  const [index, setIndex] = useState(0)
  const [saved, setSaved] = useState<OnboardingExpense[]>([])
  const [lastResult, setLastResult] = useState<{ text: string; saved: boolean } | null>(null)
  const [finished, setFinished] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  // Mientras la push está llegando (invisible) no responde: un doble toque no resuelve la siguiente.
  const [ready, setReady] = useState(false)
  const arrival = useRef(new Animated.Value(0)).current
  const completeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const push = DEMO_PUSHES[index]
  const amount = `${currencySymbol(currency)} ${push.amount.toFixed(2)}`
  const { title, body } = pushText(push, amount)
  const today = new Date()

  // Cada push "llega" un momento después de mostrar la anterior resuelta.
  useEffect(() => {
    setReady(false)
    arrival.setValue(0)
    Animated.timing(arrival, { toValue: 1, duration: 380, delay: 450, useNativeDriver: true })
      .start(() => setReady(true))
  }, [index, arrival])

  useEffect(() => () => {
    if (completeTimer.current) clearTimeout(completeTimer.current)
  }, [])

  function openSheet() {
    setPicked(push.categoryId)
    setSheetOpen(true)
  }

  function resolve(save: boolean, categoryId: number | null) {
    setSheetOpen(false)
    const nextSaved = save
      ? [...saved, {
          description: push.description,
          amount: push.amount,
          date: toLocalIsoDate(today),
          currency,
          categoryLocalId: categoryId,
        }]
      : saved
    const name = categoryName(categoryId)
    setLastResult({
      text: save
        ? name ? `${push.description} guardado en ${name}` : `${push.description} guardado`
        : `${push.description} descartado`,
      saved: save,
    })
    setSaved(nextSaved)

    if (index + 1 < DEMO_PUSHES.length) {
      setIndex(index + 1)
      return
    }
    // La última: se deja ver el resultado antes de seguir.
    setFinished(true)
    const duplicateAvoided = !save && push.kind === 'duplicate'
    completeTimer.current = setTimeout(() => onComplete(nextSaved, duplicateAvoided), 900)
  }

  const coachedAction = push.kind === 'duplicate' ? 'discard' : push.kind === 'uncategorized' ? 'assign' : 'save'
  const actions: { id: 'discard' | 'save' | 'edit' | 'assign'; label: string; onPress: () => void }[] =
    push.kind === 'uncategorized'
      ? [
          { id: 'discard', label: 'Descartar', onPress: () => resolve(false, null) },
          { id: 'assign', label: 'Asignar categoría', onPress: openSheet },
        ]
      : [
          { id: 'discard', label: 'Descartar', onPress: () => resolve(false, null) },
          { id: 'save', label: 'Guardar', onPress: () => resolve(true, push.categoryId) },
          { id: 'edit', label: 'Editar', onPress: openSheet },
        ]

  const sheetCoach = push.kind === 'duplicate'
    ? 'Este ya lo anotaste ayer. Toca Descartar.'
    : picked == null ? 'Elige su categoría y guárdalo.' : 'Todo bien. Toca Guardar.'

  return (
    <View style={styles.container}>
      <View style={[styles.header, compact && styles.headerCompact]}>
        <Text style={styles.badge}>EJEMPLO</Text>
        <Text style={styles.heading}>{push.heading}</Text>
        <Text style={styles.subheading}>{push.subheading}</Text>
      </View>

      <ScrollView
        style={styles.lockScreen}
        contentContainerStyle={[styles.lockContent, compact && styles.lockContentCompact]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.clock, compact && styles.clockCompact]}>{push.time}</Text>
        <Text style={styles.date}>
          {today.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}
        </Text>

        {lastResult && (
          <View style={[styles.resultChip, !lastResult.saved && styles.resultChipDiscarded]}>
            <Ionicons
              name={lastResult.saved ? 'checkmark' : 'close'}
              size={14}
              color={lastResult.saved ? '#4ade80' : '#9ca3af'}
            />
            <Text style={[styles.resultText, !lastResult.saved && styles.resultTextDiscarded]}>{lastResult.text}</Text>
          </View>
        )}

        {!finished && (
          <Animated.View
            key={index}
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
              onPress={openSheet}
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
                  {actions.map(a => (
                    <TouchableOpacity
                      key={a.id}
                      style={[
                        styles.pushAction,
                        a.id === 'assign' && styles.pushActionWide,
                        a.id === coachedAction && styles.pushActionCoach,
                      ]}
                      onPress={a.onPress}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.pushActionText}>{a.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </Pressable>

            <View style={styles.coach}>
              <Ionicons name="caret-up" size={18} color="#16a34a" style={styles.coachCaret} />
              <View style={styles.coachBubble}>
                <Text style={styles.coachText}>{coachText(push.kind)}</Text>
              </View>
            </View>
          </Animated.View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.counter}>{Math.min(index + 1, DEMO_PUSHES.length)} de {DEMO_PUSHES.length}</Text>
        <TouchableOpacity style={styles.skipBtn} onPress={onSkip} activeOpacity={0.7}>
          <Text style={styles.skipText}>Saltar demo</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={sheetOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSheetOpen(false)}
      >
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSheetOpen(false)} accessibilityLabel="Cerrar" />
          <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
            <View style={styles.handle} />
            <Text style={styles.sheetMeta}>Del correo de tu banco · hoy, {push.time}</Text>
            <Text style={styles.sheetAmount}>{amount}</Text>
            <Text style={styles.sheetDescription}>{push.description}</Text>
            {push.kind === 'duplicate' && (
              <Text style={styles.sheetWarning}>Ya tienes {amount} en {push.description} el {yesterdayLabel()}.</Text>
            )}

            <Text style={styles.sheetLabel}>CATEGORÍA</Text>
            <View style={styles.chips}>
              {DEMO_CATEGORIES.map(c => {
                const selected = c.id === picked
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.chip, selected && { borderColor: c.color, backgroundColor: c.color + '26' }]}
                    onPress={() => setPicked(c.id)}
                    activeOpacity={0.8}
                  >
                    <CategoryIcon icon={c.icon} color={c.color} size={30} />
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{c.name}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            <View style={styles.sheetCoach}>
              <Text style={styles.coachText}>{sheetCoach}</Text>
            </View>

            <View style={styles.reviewActions}>
              <View style={styles.reviewItem}>
                <TouchableOpacity
                  style={[styles.reviewBtn, styles.discardBtn]}
                  onPress={() => resolve(false, null)}
                  activeOpacity={0.7}
                  accessibilityLabel="Descartar"
                >
                  <Ionicons name="close" size={26} color="#ef4444" />
                </TouchableOpacity>
                <Text style={styles.reviewLabel}>Descartar</Text>
              </View>
              <View style={styles.reviewItem}>
                <TouchableOpacity
                  style={[styles.reviewBtn, styles.saveBtn, picked == null && styles.reviewBtnDisabled]}
                  onPress={() => resolve(true, picked)}
                  disabled={picked == null}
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
  container: { flex: 1, backgroundColor: '#111827' },

  header: { alignItems: 'center', paddingHorizontal: 28, paddingBottom: 20 },
  headerCompact: { paddingBottom: 12 },
  badge: {
    overflow: 'hidden',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#4ade8066',
    backgroundColor: '#16a34a1f',
    color: '#86efac',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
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

  resultChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#16a34a80',
    backgroundColor: '#052e16',
    marginBottom: 10,
  },
  resultChipDiscarded: { borderColor: '#374151', backgroundColor: '#1f2937' },
  resultText: { color: '#bbf7d0', fontSize: 13, fontWeight: '600' },
  resultTextDiscarded: { color: '#d1d5db' },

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
  pushActionWide: { flex: 1.6 },
  pushActionCoach: { borderWidth: 2, borderColor: '#16a34a', backgroundColor: '#16a34a1f' },
  pushActionText: { color: '#15803d', fontSize: 14, fontWeight: '700' },

  coach: { alignItems: 'center', marginTop: 6 },
  coachCaret: { marginBottom: -6 },
  coachBubble: {
    maxWidth: 280,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#16a34a',
    backgroundColor: '#052e16',
  },
  coachText: { color: '#bbf7d0', fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'center' },

  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 4 },
  counter: { color: '#9ca3af', fontSize: 13 },
  skipBtn: { minHeight: 44, justifyContent: 'center' },
  skipText: { color: '#9ca3af', fontSize: 14 },

  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.62)' },
  sheet: {
    backgroundColor: '#1f2937',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 10,
    paddingHorizontal: 20,
  },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#4b5563', marginBottom: 18 },
  sheetMeta: { color: '#9ca3af', fontSize: 13 },
  sheetAmount: { color: '#f9fafb', fontSize: 34, lineHeight: 40, fontWeight: '800', marginTop: 4 },
  sheetDescription: { color: '#e5e7eb', fontSize: 18, fontWeight: '600' },
  sheetWarning: { color: '#fb923c', fontSize: 14, lineHeight: 20, marginTop: 6 },
  sheetLabel: { color: '#9ca3af', fontSize: 12, fontWeight: '600', letterSpacing: 0.8, marginTop: 18, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#374151',
    backgroundColor: '#111827',
  },
  chipText: { color: '#e5e7eb', fontSize: 15, fontWeight: '600', flexShrink: 1 },
  chipTextSelected: { color: '#f9fafb' },
  sheetCoach: {
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#16a34a',
    backgroundColor: '#052e16',
  },
  reviewActions: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 32, paddingTop: 16 },
  reviewItem: { alignItems: 'center', gap: 4 },
  reviewBtn: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  reviewBtnDisabled: { opacity: 0.4 },
  discardBtn: { backgroundColor: '#ef444422', borderColor: '#ef4444' },
  saveBtn: { backgroundColor: '#10b98122', borderColor: '#10b981' },
  reviewLabel: { color: '#9ca3af', fontSize: 12, fontWeight: '600' },
})
