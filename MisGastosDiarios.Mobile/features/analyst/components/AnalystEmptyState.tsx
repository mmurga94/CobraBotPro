import { Ionicons } from '@expo/vector-icons'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GradientIcon } from '@/components/GradientIcon'

const SUGGESTIONS: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'calendar-outline', text: '¿Cómo me fue este mes?' },
  { icon: 'trending-down-outline', text: '¿En qué puedo gastar menos?' },
  { icon: 'car-outline', text: 'Quiero comprar un carro, ¿en qué debería gastar menos?' },
  { icon: 'git-compare-outline', text: 'Compara este mes con el anterior' },
]

export function AnalystEmptyState({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.iconCircle}>
        <GradientIcon name="sparkles-outline" size={38} />
      </View>
      <Text style={styles.title}>Tu analista de gastos</Text>
      <Text style={styles.subtitle}>
        Pregúntame en qué se te va la plata, dónde recortar o cómo ahorrar para una meta. Reviso tus
        gastos y presupuestos del período que haga falta.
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

      <Text style={styles.footnote}>Solo conoce los gastos que registras en Cerdito, no tus ingresos.</Text>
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
