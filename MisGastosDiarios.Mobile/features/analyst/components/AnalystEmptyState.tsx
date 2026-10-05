import { Ionicons } from '@expo/vector-icons'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GradientIcon } from '@/components/GradientIcon'

const SUGGESTIONS: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'analytics-outline', text: 'Analiza mis gastos, ingresos y presupuesto de este mes' },
  { icon: 'repeat-outline', text: '¿Qué hábitos me están costando más?' },
  { icon: 'airplane-outline', text: 'Quiero viajar a Europa, ¿cómo ahorro para eso?' },
  { icon: 'wallet-outline', text: 'Con lo que gano, ¿cuánto debería ahorrar al mes?' },
]

export function AnalystEmptyState({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.iconCircle}>
        <GradientIcon name="sparkles-outline" size={38} />
      </View>
      <Text style={styles.title}>Tu analista de gastos</Text>
      <Text style={styles.subtitle}>
        Busco los hábitos que te están costando plata y te digo qué reglas seguir, cuánto ahorrar según lo
        que ganas y cómo llegar a tus metas.
      </Text>

      <View style={styles.suggestions}>
        {SUGGESTIONS.map(s => (
          <TouchableOpacity key={s.text} style={styles.suggestion} onPress={() => onAsk(s.text)} activeOpacity={0.8}>
            <View style={styles.suggestionIcon}>
              <Ionicons name={s.icon} size={16} color="#a78bfa" />
            </View>
            <Text style={styles.suggestionText}>{s.text}</Text>
            <Ionicons name="chevron-forward" size={16} color="#a78bfa" />
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.footnote}>Solo conoce los gastos, ingresos y metas que registras en Cerdito.</Text>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: 20, paddingBottom: 12 },
  iconCircle: {
    alignSelf: 'center',
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { color: '#ffffff', fontSize: 20, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: '#9ca3af', fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 8, marginBottom: 24 },
  suggestions: { gap: 10 },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#a78bfa1a',
    borderWidth: 1,
    borderColor: '#a78bfa66',
  },
  suggestionIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#a78bfa22',
  },
  suggestionText: { flex: 1, color: '#c4b5fd', fontSize: 13, fontWeight: '600' },
  footnote: { color: '#6b7280', fontSize: 12, textAlign: 'center', marginTop: 20 },
})
