import { ReactNode, useEffect, useState } from 'react'
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import * as Clipboard from 'expo-clipboard'
import * as WebBrowser from 'expo-web-browser'
import { GradientIcon } from '@/components/GradientIcon'
import { useAuth } from '@/features/auth/AuthContext'
import { ForwardingConfirmation } from '@/features/emailForwarding/api/emailForwardingApi'
import { GuideImages } from '@/features/emailForwarding/components/GuideImages'
import { ADD_ADDRESS_GUIDE, CONFIRM_GUIDE, FILTER_GUIDE } from '@/features/emailForwarding/gmailGuide'
import { useEmailForwarding } from '@/features/emailForwarding/hooks/useEmailForwarding'
import { sendSetupSteps } from '@/features/emailForwarding/utils/sendSetupSteps'
import { ConnectGmailRow } from '@/features/gmail/components/ConnectGmailRow'
import { OutlookCard } from '@/features/outlook/components/OutlookCard'
import { useOutlookConnection } from '@/features/outlook/hooks/useOutlookConnection'

/**
 * Correos del banco: los consumos entran solos a la revisión. Outlook se conecta con un toque y Microsoft nos
 * avisa de cada correo; con Gmail (que para leer el correo exige una auditoría paga) el usuario reenvía los
 * correos de consumo a su dirección de Cerdito con un filtro, sin darnos acceso a su correo.
 */
export default function EmailForwardingScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { user } = useAuth()
  const { data, isLoading, isRegenerating, error, refetch, regenerate, confirmationOpened } = useEmailForwarding()
  const outlook = useOutlookConnection()
  const [refreshing, setRefreshing] = useState(false)
  // Se abrió el correo con los pasos: el resto lo hace en la computadora.
  const [stepsSent, setStepsSent] = useState(false)

  async function onRefresh() {
    setRefreshing(true)
    await Promise.all([refetch(), outlook.refetch()])
    setRefreshing(false)
  }

  function confirmRegenerate() {
    Alert.alert(
      'Cambiar dirección',
      'La dirección actual dejará de recibir correos. Tendrás que agregar la nueva en Gmail y cambiarla en el filtro.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cambiar',
          style: 'destructive',
          onPress: () => regenerate().catch(() =>
            Alert.alert('Error', 'No se pudo cambiar la dirección. Inténtalo de nuevo.')),
        },
      ],
    )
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
        <Text style={styles.headerTitle}>Correos del banco</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#a78bfa" />}
      >
        <OutlookCard
          status={outlook.status}
          isBusy={outlook.isBusy}
          error={outlook.error}
          onConnect={() => void outlook.connect()}
          onDisconnect={() => void outlook.disconnect()}
        />

        <Text style={styles.sectionTitle}>Gmail y otros correos</Text>
        <View style={styles.hint}>
          <GradientIcon name="sparkles-outline" size={16} />
          <Text style={styles.hintText}>
            Reenvía a Cerdito los correos de consumo de tu banco y los registramos solos. No necesitamos acceso a
            tu correo: solo vemos lo que reenvías.
          </Text>
        </View>

        {data ? (
          <>
            <AddressCard
              address={data.address}
              lastEmailReceivedAt={data.lastEmailReceivedAt}
              awaitingConfirmation={data.pendingConfirmation !== null && !data.pendingConfirmation.openedAt}
            />

            {data.pendingConfirmation && (
              <ConfirmationCard confirmation={data.pendingConfirmation} onOpened={() => void confirmationOpened()} />
            )}

            <Text style={styles.sectionTitle}>Cómo configurarlo en Gmail</Text>
            <TouchableOpacity
              onPress={() => void sendSetupSteps(data, user?.email).then(setStepsSent)}
              style={styles.sendStepsBtn}
              activeOpacity={0.8}
            >
              <Ionicons name="mail-outline" size={18} color="#c4b5fd" />
              <Text style={styles.sendStepsText}>Enviarme estos pasos por correo</Text>
            </TouchableOpacity>
            {stepsSent && (
              <View style={styles.sentNote}>
                <Ionicons name="checkmark-circle" size={16} color="#4ade80" />
                <Text style={styles.sentNoteText}>Entra a tu correo en la computadora y sigue los pasos desde ahí.</Text>
              </View>
            )}
            {/* Si cambian los pasos, cambiarlos también en el correo de sendSetupSteps. */}
            <View style={styles.steps}>
              <Step number={1} title="Agrega tu dirección">
                <Text style={styles.stepText}>
                  En la computadora, abre Gmail y haz clic en ⚙ → «Ver toda la configuración» → «Reenvío y correo
                  POP/IMAP» → «Agregar una dirección de reenvío». Pega tu dirección de Cerdito y acepta los avisos
                  de Gmail.
                </Text>
                <GuideImages images={ADD_ADDRESS_GUIDE} />
              </Step>
              <Step number={2} title="Confirma el reenvío">
                <Text style={styles.stepText}>
                  Toca «Confirmar el reenvío», que aparece aquí arriba en unos segundos, y en la página de Google
                  toca «Confirmar». Después recarga Gmail en la computadora; no hace falta activar ahí el reenvío.
                </Text>
                <GuideImages images={CONFIRM_GUIDE} />
              </Step>
              <Step number={3} title="Crea el filtro de tu banco">
                <Text style={styles.stepText}>
                  En Gmail, haz clic en el ícono de opciones de la barra de búsqueda (a la derecha) y pega esto en
                  «De»:
                </Text>
                <View style={styles.filterBox}>
                  <Text style={styles.filterText} selectable>{data.senderFilter}</Text>
                  <CopyButton value={data.senderFilter} />
                </View>
                <Text style={styles.stepText}>
                  Haz clic en «Crear filtro», marca «Reenviar a», elige tu dirección de Cerdito y haz clic en
                  «Crear filtro».
                </Text>
                <GuideImages images={FILTER_GUIDE} />
              </Step>
              <Step number={4} title="Listo" last>
                <Text style={styles.stepText}>
                  Cada consumo nuevo te llega como notificación para revisarlo. Para probar, reenvía a tu dirección
                  de Cerdito un correo de consumo de tu banco.
                </Text>
              </Step>
            </View>

            <Text style={styles.note}>
              ¿Usas otro correo? Crea una regla que reenvíe los correos de tu banco a tu dirección de Cerdito.
            </Text>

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
        ) : isLoading ? (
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

        <ConnectGmailRow />
      </ScrollView>
    </LinearGradient>
  )
}

function AddressCard({ address, lastEmailReceivedAt, awaitingConfirmation }: {
  address: string
  lastEmailReceivedAt: string | null
  awaitingConfirmation: boolean
}) {
  const status = lastEmailReceivedAt
    ? { color: '#4ade80', text: `Funcionando · último correo ${formatWhen(lastEmailReceivedAt)}` }
    : awaitingConfirmation
      ? { color: '#fbbf24', text: 'Gmail pidió confirmar el reenvío' }
      : { color: '#9ca3af', text: 'Todavía no llega ningún correo' }

  return (
    <LinearGradient
      colors={['#20458a', 'rgba(16,25,64,0.5)', 'rgba(13,20,44,0)', 'rgba(13,20,44,0)', 'rgba(41,24,67,0.5)', '#3a184c']}
      locations={[0, 0.15, 0.30, 0.70, 0.95, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <Text style={styles.label}>Tu dirección de Cerdito</Text>
      <Text style={styles.address} selectable>{address}</Text>
      <View style={styles.cardFooter}>
        <View style={styles.status}>
          <View style={[styles.statusDot, { backgroundColor: status.color }]} />
          <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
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
        <Text style={styles.confirmedText}>Sigue con el filtro de tu banco (paso 3).</Text>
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

function Step({ number, title, last, children }: { number: number; title: string; last?: boolean; children: ReactNode }) {
  return (
    <View style={[styles.step, !last && styles.stepDivider]}>
      <View style={styles.stepNumber}>
        <Text style={styles.stepNumberText}>{number}</Text>
      </View>
      <View style={styles.flex}>
        <Text style={styles.stepTitle}>{title}</Text>
        {children}
      </View>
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

/** "hoy 14:05", "ayer 09:10" o "15 ago 12:10". */
function formatWhen(iso: string): string {
  const date = new Date(iso)
  const time = date.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)

  if (date.toDateString() === new Date().toDateString()) return `hoy ${time}`
  if (date.toDateString() === yesterday.toDateString()) return `ayer ${time}`
  return `${date.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })} ${time}`
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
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
  hint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  hintText: { flex: 1, color: '#c4b5fd', fontSize: 13, lineHeight: 19 },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#3730a366',
    overflow: 'hidden',
  },
  label: { color: '#9ca3af', fontSize: 12, marginBottom: 6 },
  address: { color: '#f9fafb', fontSize: 19, fontWeight: '700' },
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
  sectionTitle: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginBottom: 8, marginLeft: 2 },
  sendStepsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  sendStepsText: { color: '#c4b5fd', fontSize: 15, fontWeight: '700' },
  sentNote: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12, marginHorizontal: 2 },
  sentNoteText: { flex: 1, color: '#4ade80', fontSize: 13, lineHeight: 18 },
  steps: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.04)',
    marginBottom: 12,
  },
  step: { flexDirection: 'row', gap: 12, padding: 12 },
  stepDivider: { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { color: '#a78bfa', fontSize: 12, fontWeight: '700' },
  stepTitle: { color: '#f9fafb', fontSize: 14, fontWeight: '600', marginBottom: 2 },
  stepText: { color: '#9ca3af', fontSize: 13, lineHeight: 19 },
  filterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    marginVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
  },
  filterText: { flex: 1, color: '#e5e7eb', fontSize: 12, lineHeight: 17 },
  note: { color: '#6b7280', fontSize: 12, lineHeight: 17, marginHorizontal: 2, marginBottom: 20 },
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
