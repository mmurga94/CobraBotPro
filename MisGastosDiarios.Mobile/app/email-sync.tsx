import { useState } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { GradientIcon } from '@/components/GradientIcon'
import { SUPPORTED_SOURCES } from '@/constants/supportedSources'
import { ForwardingCard } from '@/features/emailForwarding/components/ForwardingCard'
import { useEmailForwarding } from '@/features/emailForwarding/hooks/useEmailForwarding'
import { OutlookCard } from '@/features/outlook/components/OutlookCard'
import { useOutlookConnection } from '@/features/outlook/hooks/useOutlookConnection'

/**
 * Sincronizar correo: desde qué correo entran solos los consumos que avisa el banco. Outlook se conecta acá con un
 * toque; Gmail reenvía los avisos a la dirección de Cerdito, con los pasos en /email-forwarding.
 */
export default function EmailSyncScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const outlook = useOutlookConnection()
  const forwarding = useEmailForwarding({ poll: false })
  const [refreshing, setRefreshing] = useState(false)

  async function onRefresh() {
    setRefreshing(true)
    await Promise.all([outlook.refetch(), forwarding.refetch()])
    setRefreshing(false)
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
        <Text style={styles.headerTitle}>Sincronizar correo</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#a78bfa" />}
      >
        <View style={styles.hint}>
          <GradientIcon name="sparkles-outline" size={16} />
          <Text style={styles.hintText}>
            Conecta el correo donde te llegan los avisos de tu banco: cada consumo se registra solo y te llega una
            notificación para revisarlo.
          </Text>
        </View>

        {/* Las dos tarjetas juntas: que no aparezca primero una y después la otra encima. */}
        {outlook.isLoading || forwarding.isLoading ? (
          <ActivityIndicator color="#a78bfa" style={styles.loading} />
        ) : (
          <>
            <OutlookCard
              status={outlook.status}
              isBusy={outlook.isBusy}
              error={outlook.error}
              onConnect={() => void outlook.connect()}
              onDisconnect={() => void outlook.disconnect()}
            />
            <ForwardingCard
              data={forwarding.data}
              error={forwarding.error}
              onOpen={() => router.push('/email-forwarding')}
            />
          </>
        )}

        {/* Con Outlook y con Gmail: lo que se lee depende del banco, no del correo. */}
        <View style={styles.sources}>
          <Text style={styles.sourcesTitle}>Bancos y billeteras que Cerdito lee</Text>
          {SUPPORTED_SOURCES.map((source, i) => (
            <View key={source.id} style={[styles.sourceRow, i > 0 && styles.sourceDivider]}>
              <Text style={styles.sourceName}>{source.name}</Text>
              <Text style={styles.sourceDetail}>{source.detail}</Text>
            </View>
          ))}
          <Text style={styles.sourcesNote}>
            ¿Tu banco no está? Sus consumos los anotas con una foto o a mano, en segundos.
          </Text>
        </View>
      </ScrollView>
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
  loading: { paddingVertical: 48 },
  sources: {
    padding: 14,
    marginBottom: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.04)',
  },
  sourcesTitle: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginBottom: 4 },
  sourceRow: { paddingVertical: 10, gap: 2 },
  sourceDivider: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  sourceName: { color: '#f9fafb', fontSize: 14, fontWeight: '700' },
  sourceDetail: { color: '#9ca3af', fontSize: 13, lineHeight: 18 },
  sourcesNote: { color: '#c4b5fd', fontSize: 12, lineHeight: 17, marginTop: 6 },
})
