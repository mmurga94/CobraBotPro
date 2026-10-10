import { LinearGradient } from 'expo-linear-gradient'
import { Linking, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GradientIcon } from '@/components/GradientIcon'
import { PRIVACY_POLICY_URL } from '@/constants/legalLinks'

type Props = {
  visible: boolean
  onAccept: () => void
  onDecline: () => void
}

// Lo que va a OpenAI. Si se suma una función con IA, va acá (y en la política de privacidad).
const SHARED_DATA = [
  'Tus gastos, ingresos, presupuestos y metas, cuando le preguntas al Analista IA o a «¿Puedo gastar?».',
  'Las fotos de recibos que importas.',
  'Los correos de tu banco que no logramos leer.',
]

/** El aviso antes de usar la IA por primera vez (ver useAiConsent). Cerrarlo sin aceptar es "Ahora no". */
export function AiConsentSheet({ visible, onAccept, onDecline }: Props) {
  const insets = useSafeAreaInsets()

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onDecline}>
      <Pressable style={styles.backdrop} onPress={onDecline}>
        <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]} onPress={e => e.stopPropagation()}>
          <LinearGradient colors={['#0b1a3a', '#071734']} style={StyleSheet.absoluteFillObject} />
          <View style={styles.handle} />

          <View style={styles.titleRow}>
            <GradientIcon name="sparkles" size={20} />
            <Text style={styles.title}>Antes de usar la IA</Text>
          </View>

          <Text style={styles.text}>Para responderte, Cerdito le envía a OpenAI, un servicio de inteligencia artificial:</Text>
          {SHARED_DATA.map(item => (
            <View key={item} style={styles.bulletRow}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.bulletText}>{item}</Text>
            </View>
          ))}

          <Text style={styles.note}>
            OpenAI no usa estos datos para entrenar sus modelos. Puedes quitar el permiso cuando quieras desde el menú.
          </Text>
          <TouchableOpacity onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)} activeOpacity={0.7}>
            <Text style={styles.link}>Política de privacidad</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.acceptBtn} onPress={onAccept} activeOpacity={0.8}>
            <Text style={styles.acceptText}>Aceptar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.declineBtn} onPress={onDecline} activeOpacity={0.7}>
            <Text style={styles.declineText}>Ahora no</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    overflow: 'hidden',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'rgba(255,255,255,0.10)',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#4b5563', marginBottom: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  title: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
  text: { color: '#e5e7eb', fontSize: 14, lineHeight: 20, marginBottom: 8 },
  bulletRow: { flexDirection: 'row', gap: 8, marginBottom: 6, paddingRight: 8 },
  bullet: { color: '#a78bfa', fontSize: 14, lineHeight: 20 },
  bulletText: { flex: 1, color: '#e5e7eb', fontSize: 14, lineHeight: 20 },
  note: { color: '#9ca3af', fontSize: 13, lineHeight: 18, marginTop: 8 },
  link: { color: '#a78bfa', fontSize: 13, fontWeight: '600', marginTop: 8, alignSelf: 'flex-start' },
  acceptBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#0A84FF',
  },
  acceptText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  declineBtn: { alignItems: 'center', paddingVertical: 12, marginTop: 4 },
  declineText: { color: '#9ca3af', fontSize: 15, fontWeight: '600' },
})
