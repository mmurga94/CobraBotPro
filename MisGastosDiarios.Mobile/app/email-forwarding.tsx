import { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import * as Clipboard from 'expo-clipboard'
import * as WebBrowser from 'expo-web-browser'
import { GradientIcon } from '@/components/GradientIcon'
import { useAuth } from '@/features/auth/AuthContext'
import { ForwardingConfirmation } from '@/features/emailForwarding/api/emailForwardingApi'
import { useEmailForwarding } from '@/features/emailForwarding/hooks/useEmailForwarding'
import { formatWhen } from '@/features/emailForwarding/utils/formatWhen'
import { sendSetupSteps } from '@/features/emailForwarding/utils/sendSetupSteps'

const STEPS_SENT_KEY = 'emailForwarding.stepsSentFor'

/**
 * Conectar con Gmail: el usuario reenvía (con un filtro de Gmail) los correos de consumo a su dirección de
 * Cerdito y los consumos entran solos a la revisión, sin darnos acceso a su correo. Se llega desde "Sincronizar
 * correo" o desde la push en que Gmail pide confirmar el reenvío. Los pasos no están acá: se hacen en la
 * computadora, con la guía web que Cerdito le manda por correo. Acá se ve la dirección (también va en ese correo),
 * se confirma el reenvío y se ve cómo va.
 */
export default function EmailForwardingScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { user } = useAuth()
  const { data, isLoading, isRegenerating, error, refetch, regenerate, confirmationOpened } = useEmailForwarding()
  const [refreshing, setRefreshing] = useState(false)
  // Para qué dirección se mandó los pasos, en este teléfono (undefined mientras se lee): al volver, p. ej. a leer la
  // dirección para escribirla en Gmail, no se vuelve a "Te enviaremos los pasos". Con una dirección nueva, sí.
  const [stepsSentFor, setStepsSentFor] = useState<string | null>()
  const [sendingSteps, setSendingSteps] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem(STEPS_SENT_KEY).then(setStepsSentFor, () => setStepsSentFor(null))
  }, [])

  async function onRefresh() {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }

  function confirmRegenerate() {
    Alert.alert(
      'Cambiar dirección',
      'La dirección actual dejará de recibir correos. Tendrás que enviarte los pasos de nuevo y hacerlos otra vez en Gmail con la nueva.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cambiar',
          style: 'destructive',
          // El correo que ya se mandó trae la dirección vieja: con la nueva vuelve a "Te enviaremos los pasos".
          onPress: () => regenerate().catch(() =>
            Alert.alert('Error', 'No se pudo cambiar la dirección. Inténtalo de nuevo.')),
        },
      ],
    )
  }

  // Sin empezar, lo único que se ve es que los pasos le llegan por correo. Después, la dirección y el botón de
  // confirmar el reenvío cuando Gmail lo pide (también si llega desde la push, desde otro teléfono).
  const started = stepsSentFor === data?.address || !!data?.pendingConfirmation || !!data?.lastEmailReceivedAt

  async function sendSteps() {
    if (!data || sendingSteps) return
    const { address } = data
    setSendingSteps(true)
    const delivery = await sendSetupSteps(data, user?.email)
    setSendingSteps(false)
    if (delivery === 'shared') return
    // Al reenviarlos la pantalla no cambia: se avisa que salieron.
    if (started && delivery === 'sent') {
      Alert.alert('Listo', `Te enviamos los pasos de nuevo${user?.email ? ` a ${user.email}` : ''}.`)
    }
    setStepsSentFor(address)
    AsyncStorage.setItem(STEPS_SENT_KEY, address).catch(() => {})
  }

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <FontAwesome name="arrow-left" size={18} color="#9ca3af" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Conectar con Gmail</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#a78bfa" />}
      >
        {data && stepsSentFor !== undefined ? (
          !started ? (
            <SendStepsCard email={user?.email} sending={sendingSteps} onSend={() => void sendSteps()} />
          ) : (
            <>
              {data.pendingConfirmation && (
                <ConfirmationCard confirmation={data.pendingConfirmation} onOpened={() => void confirmationOpened()} />
              )}

              <AddressCard
                address={data.address}
                lastEmailReceivedAt={data.lastEmailReceivedAt}
                awaitingConfirmation={data.pendingConfirmation !== null && !data.pendingConfirmation.openedAt}
              />

              {!data.lastEmailReceivedAt && (
                <StepsSentCard
                  email={user?.email}
                  waiting={!data.pendingConfirmation}
                  sending={sendingSteps}
                  onResend={() => void sendSteps()}
                />
              )}

              <TouchableOpacity
                onPress={confirmRegenerate}
                disabled={isRegenerating}
                style={styles.regenerateBtn}
                activeOpacity={0.7}
              >
                {isRegenerating ? (
                  <ActivityIndicator color="#9ca3af" size="small" />
                ) : (
                  <Text style={styles.regenerateText}>Cambiar dirección</Text>
                )}
              </TouchableOpacity>
            </>
          )
        ) : isLoading || data ? (
          <View style={styles.centered}>
            <ActivityIndicator color="#a78bfa" />
          </View>
        ) : (
          <View style={styles.centered}>
            <Text style={styles.errorText}>{error ?? 'No se pudo cargar tu dirección.'}</Text>
            <TouchableOpacity onPress={() => void refetch()} style={styles.retryBtn} activeOpacity={0.8}>
              <Text style={styles.retryText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </LinearGradient>
  )
}

/** Lo primero que se ve: los pasos le llegan por correo, a su email, para seguirlos en la computadora. */
function SendStepsCard({ email, sending, onSend }: { email: string | undefined; sending: boolean; onSend: () => void }) {
  return (
    <View style={styles.sendCard}>
      <GradientIcon name="mail-outline" size={32} />
      <Text style={styles.sendTitle}>Te enviaremos los pasos a tu correo</Text>
      {/* Lo que más se pasa por alto: desde el celular no se puede. */}
      <View style={styles.computerBadge}>
        <Ionicons name="desktop-outline" size={20} color="#fde68a" />
        <Text style={styles.computerText}>Se hace desde una computadora</Text>
      </View>
      <Text style={styles.sendText}>
        Te enviaremos los pasos
        {email ? <> a <Text style={styles.email}>{email}</Text></> : ' a tu correo'}: ábrelos en la computadora y
        síguelos ahí. Gmail se conecta una sola vez.
      </Text>
      <TouchableOpacity onPress={onSend} disabled={sending} style={styles.sendBtn} activeOpacity={0.8}>
        {sending ? (
          <ActivityIndicator color="#ffffff" size="small" />
        ) : (
          <>
            <Ionicons name="mail-outline" size={18} color="#ffffff" />
            <Text style={styles.sendBtnText}>Enviarme los pasos</Text>
          </>
        )}
      </TouchableOpacity>
      <Text style={styles.sendNote}>Llega en unos segundos. Si no lo ves, revisa Spam o Promociones.</Text>
    </View>
  )
}

/**
 * Ya se mandó los pasos y Gmail todavía no reenvía nada. Mientras Gmail no pida confirmar, dice que el botón aparece
 * acá (la pantalla pregunta cada 5 s).
 */
function StepsSentCard({ email, waiting, sending, onResend }: {
  email: string | undefined
  waiting: boolean
  sending: boolean
  onResend: () => void
}) {
  return (
    <View style={styles.sentCard}>
      <View style={styles.sentRow}>
        <Ionicons name="checkmark-circle" size={18} color="#4ade80" />
        <Text style={styles.sentTitle}>
          Te enviamos los pasos{email ? <> a <Text style={styles.email}>{email}</Text></> : ' a tu correo'}
        </Text>
      </View>
      <Text style={styles.sentText}>
        Ábrelos en la computadora y síguelos ahí. Si no los ves, revisa Spam o Promociones.
      </Text>
      {waiting && (
        <View style={styles.waiting}>
          <ActivityIndicator color="#a78bfa" size="small" />
          <Text style={styles.waitingText}>
            Cuando agregues tu dirección en Gmail, aquí aparece el botón «Confirmar el reenvío».
          </Text>
        </View>
      )}
      <TouchableOpacity onPress={onResend} disabled={sending} style={styles.resendBtn} activeOpacity={0.7}>
        {sending ? (
          <ActivityIndicator color="#a78bfa" size="small" />
        ) : (
          <Text style={styles.resendText}>Volver a enviarme los pasos</Text>
        )}
      </TouchableOpacity>
    </View>
  )
}

/** La dirección, en grande: el usuario la escribe en Gmail, en la computadora. */
function AddressCard({ address, lastEmailReceivedAt, awaitingConfirmation }: {
  address: string
  lastEmailReceivedAt: string | null
  awaitingConfirmation: boolean
}) {
  // Un pedido de Gmail sin confirmar va primero, aunque ya haya llegado algún correo (uno reenviado a mano). Sin
  // correos todavía no lleva estado: lo que falta lo dicen las tarjetas de abajo.
  const status = awaitingConfirmation
    ? { color: '#fbbf24', text: 'Gmail pidió confirmar el reenvío' }
    : lastEmailReceivedAt
      ? { color: '#4ade80', text: `Conectado · último correo ${formatWhen(lastEmailReceivedAt)}` }
      : null
  const at = address.indexOf('@')

  return (
    <LinearGradient
      colors={['#20458a', 'rgba(16,25,64,0.5)', 'rgba(13,20,44,0)', 'rgba(13,20,44,0)', 'rgba(41,24,67,0.5)', '#3a184c']}
      locations={[0, 0.15, 0.30, 0.70, 0.95, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <Text style={styles.label}>Tu dirección de Cerdito</Text>
      {/* Lo que es solo suyo, más grande: es lo que se escribe mal. */}
      <Text style={styles.address} selectable>
        <Text style={styles.addressToken}>{address.slice(0, at)}</Text>
        {address.slice(at)}
      </Text>
      {!lastEmailReceivedAt && <Text style={styles.addressHint}>Escríbela en Gmail tal cual aparece.</Text>}
      <View style={styles.cardFooter}>
        <View style={styles.status}>
          {status && (
            <>
              <View style={[styles.statusDot, { backgroundColor: status.color }]} />
              <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
            </>
          )}
        </View>
        <CopyButton value={address} />
      </View>
    </LinearGradient>
  )
}

function ConfirmationCard({ confirmation, onOpened }: { confirmation: ForwardingConfirmation; onOpened: () => void }) {
  const { code, url, requestedBy, openedAt } = confirmation
  // Gmail no avisa cuando el usuario confirma: con abrir el enlace se da por hecho y el aviso se pliega. Se
  // despliega si el usuario dice que no llegó a confirmar.
  const [expanded, setExpanded] = useState(false)

  async function openLink(link: string) {
    await WebBrowser.openBrowserAsync(link)
    setExpanded(false)
    onOpened()
  }

  if (openedAt && !expanded) {
    return (
      <View style={styles.confirmed}>
        <View style={styles.confirmedRow}>
          <Ionicons name="checkmark-circle" size={18} color="#4ade80" />
          <Text style={styles.confirmedTitle}>Reenvío confirmado</Text>
        </View>
        <Text style={styles.confirmedText}>
          Sigue con el paso 3 en la computadora: actualiza Gmail y reenvía a Cerdito los correos de tu banco.
        </Text>
        <TouchableOpacity onPress={() => setExpanded(true)} style={styles.notConfirmedBtn} activeOpacity={0.7}>
          <Text style={styles.notConfirmedText}>No confirmé el reenvío</Text>
          <Ionicons name="chevron-down" size={14} color="#a78bfa" />
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.confirmation}>
      <Text style={styles.confirmationTitle}>Gmail pide confirmar el reenvío</Text>
      {url ? (
        <>
          <TouchableOpacity onPress={() => void openLink(url)} style={styles.confirmBtn} activeOpacity={0.8}>
            <Text style={styles.confirmBtnText}>Confirmar el reenvío</Text>
            <Ionicons name="open-outline" size={16} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.confirmationText}>En la página de Google, toca «Confirmar».</Text>
        </>
      ) : code ? (
        // Gmail ya no tiene dónde escribir el código: queda solo por si el correo llegó sin enlace.
        <>
          <View style={styles.codeRow}>
            <Text style={styles.code} selectable>{code}</Text>
            <CopyButton value={code} />
          </View>
          <Text style={styles.confirmationText}>Escríbelo en Gmail y haz clic en «Verificar».</Text>
        </>
      ) : null}
      {/* Cualquiera que conozca la dirección puede pedir reenviar a ella: se dice de qué cuenta vino. */}
      {requestedBy && (
        <Text style={styles.confirmationText}>Lo pidió {requestedBy}. Si esa cuenta no es tuya, no lo confirmes.</Text>
      )}
    </View>
  )
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(id)
  }, [copied])

  async function copy() {
    await Clipboard.setStringAsync(value)
    setCopied(true)
  }

  return (
    <TouchableOpacity onPress={copy} style={styles.copyBtn} activeOpacity={0.8}>
      <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={14} color="#ffffff" />
      <Text style={styles.copyText}>{copied ? 'Copiado' : 'Copiar'}</Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.10)',
  },
  backBtn: { padding: 4, marginRight: 12 },
  headerTitle: { flex: 1, color: '#ffffff', fontSize: 18, fontWeight: '700' },
  scrollContent: { padding: 12 },
  sendCard: {
    alignItems: 'center',
    padding: 20,
    marginTop: 8,
    marginBottom: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  sendTitle: { color: '#f9fafb', fontSize: 18, fontWeight: '700', textAlign: 'center', marginTop: 12 },
  computerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fbbf2466',
    backgroundColor: '#fbbf241a',
  },
  computerText: { color: '#fde68a', fontSize: 16, fontWeight: '800' },
  sendText: { color: '#d1d5db', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 12 },
  email: { color: '#f9fafb', fontWeight: '700' },
  sendBtn: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: '#0A84FF',
  },
  sendBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  sendNote: { color: '#9ca3af', fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 10 },
  sentCard: {
    padding: 14,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.04)',
  },
  sentRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sentTitle: { flex: 1, color: '#e5e7eb', fontSize: 14, fontWeight: '600' },
  // Alineados con el título, después del ícono.
  sentText: { color: '#9ca3af', fontSize: 13, lineHeight: 19, marginTop: 6, marginLeft: 26 },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, marginLeft: 26 },
  waitingText: { flex: 1, color: '#c4b5fd', fontSize: 13, lineHeight: 19 },
  resendBtn: { marginTop: 12, marginLeft: 26, alignSelf: 'flex-start' },
  resendText: { color: '#a78bfa', fontSize: 13, fontWeight: '600' },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#3730a366',
    overflow: 'hidden',
  },
  label: { color: '#9ca3af', fontSize: 12, marginBottom: 6 },
  address: { color: '#e5e7eb', fontSize: 18, fontWeight: '600' },
  addressToken: { color: '#ffffff', fontSize: 30, fontWeight: '800', letterSpacing: 1 },
  addressHint: { color: '#9ca3af', fontSize: 12, marginTop: 6 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 },
  status: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { flex: 1, fontSize: 12, fontWeight: '600' },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0A84FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  copyText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  confirmation: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fbbf2466',
    backgroundColor: '#fbbf2414',
  },
  confirmationTitle: { color: '#fde68a', fontSize: 13, fontWeight: '700' },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  code: { color: '#ffffff', fontSize: 28, fontWeight: '700', letterSpacing: 3 },
  confirmationText: { color: '#e5e7eb', fontSize: 13, lineHeight: 19, marginTop: 8 },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0A84FF',
  },
  confirmBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  confirmed: {
    padding: 14,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4ade8066',
    backgroundColor: '#4ade8014',
  },
  confirmedRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  confirmedTitle: { color: '#bbf7d0', fontSize: 14, fontWeight: '700' },
  // Alineados con el título, después del ícono.
  confirmedText: { color: '#e5e7eb', fontSize: 13, lineHeight: 19, marginTop: 6, marginLeft: 26 },
  notConfirmedBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8, marginLeft: 26, alignSelf: 'flex-start' },
  notConfirmedText: { color: '#a78bfa', fontSize: 13, fontWeight: '600' },
  regenerateBtn: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
    marginBottom: 24,
  },
  regenerateText: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 12 },
  errorText: { color: '#f87171', fontSize: 14, textAlign: 'center' },
  retryBtn: { backgroundColor: '#0A84FF', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 },
  retryText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
})
