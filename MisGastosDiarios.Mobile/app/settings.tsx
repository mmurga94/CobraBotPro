import { useCallback, useState } from 'react'
import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome } from '@expo/vector-icons'
import { useFocusEffect, useRouter } from 'expo-router'
import { PRIVACY_POLICY_URL } from '@/constants/legalLinks'
import { useAuth } from '@/features/auth/AuthContext'
import { hasAiConsent, revokeAiConsent } from '@/features/aiConsent/aiConsent'
import { useAiConsent } from '@/features/aiConsent/useAiConsent'
import { PendingAlarmSection } from '@/features/pendingAlarm/components/PendingAlarmSection'
import { apiClient } from '@/lib/apiClient'

/**
 * Configuración (desde el menú lateral): la alarma de consumos pendientes, el permiso para la IA, la política de
 * privacidad y eliminar la cuenta. Lo que se usa poco y ocupaba lugar en el menú.
 */
export default function SettingsScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { signOut } = useAuth()
  const [aiOn, setAiOn] = useState(false)
  const aiConsent = useAiConsent()

  useFocusEffect(useCallback(() => {
    void hasAiConsent().then(setAiOn)
  }, []))

  // Darlo muestra el aviso con lo que va a OpenAI; quitarlo es inmediato.
  async function handleToggleAi(value: boolean) {
    if (value) {
      setAiOn(await aiConsent.ensure())
      return
    }
    setAiOn(false)
    try {
      await revokeAiConsent()
    } catch {
      setAiOn(true)
      Alert.alert('Error', 'No se pudo quitar el permiso. Revisa tu conexión e inténtalo de nuevo.')
    }
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Eliminar cuenta',
      'Esto borrará tu cuenta y todos tus datos de forma permanente. No se puede deshacer.\n\nTu suscripción no se cancela automáticamente: gestiónala desde la App Store o Google Play.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiClient.delete('/account')
              await signOut()
            } catch {
              Alert.alert('Error', 'No se pudo eliminar la cuenta. Inténtalo de nuevo.')
            }
          },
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
        <Text style={styles.headerTitle}>Configuración</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}>
        <PendingAlarmSection />

        <Text style={styles.sectionTitle}>Privacidad</Text>
        <View style={styles.card}>
          {/* Permiso para mandar sus datos a la IA (features/aiConsent) */}
          <View style={styles.row}>
            <FontAwesome name="magic" size={18} color="#9ca3af" style={styles.rowIcon} />
            <View style={styles.rowTexts}>
              <Text style={styles.rowLabel}>IA con tus datos</Text>
              <Text style={styles.rowSub}>Analista, fotos y correos · OpenAI</Text>
            </View>
            <Switch
              value={aiOn}
              onValueChange={handleToggleAi}
              trackColor={{ false: '#374151', true: '#16a34a' }}
              thumbColor="#ffffff"
            />
          </View>
          <TouchableOpacity
            style={[styles.row, styles.rowDivider]}
            onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
            activeOpacity={0.7}
          >
            <FontAwesome name="lock" size={18} color="#9ca3af" style={styles.rowIcon} />
            <Text style={[styles.rowLabel, styles.rowTexts]}>Política de privacidad</Text>
            <FontAwesome name="external-link" size={14} color="#6b7280" />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Cuenta</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.row} onPress={handleDeleteAccount} activeOpacity={0.7}>
            <FontAwesome name="trash" size={18} color="#f87171" style={styles.rowIcon} />
            <Text style={[styles.rowLabel, styles.rowTexts, styles.danger]}>Eliminar cuenta</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      {aiConsent.sheet}
    </LinearGradient>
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
  sectionTitle: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginTop: 8, marginBottom: 8, marginLeft: 2 },
  card: {
    marginBottom: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.04)',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 14 },
  rowDivider: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  rowIcon: { width: 24 },
  rowTexts: { flex: 1 },
  rowLabel: { color: '#e5e7eb', fontSize: 15 },
  rowSub: { color: '#6b7280', fontSize: 12, marginTop: 2 },
  danger: { color: '#f87171' },
})
