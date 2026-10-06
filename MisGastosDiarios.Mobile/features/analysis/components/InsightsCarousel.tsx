import { Ionicons } from '@expo/vector-icons'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { GlassCard } from './AnalysisCards'
import { Insight } from '../utils/analytics'

function InsightIcon({ insight }: { insight: Insight }) {
  if (insight.color && insight.kind === 'frequency') {
    return <CategoryIcon icon={insight.icon} color={insight.color} size={30} />
  }
  const [name, color] = ((): [keyof typeof Ionicons.glyphMap, string] => {
    switch (insight.kind) {
      case 'pace':
        return insight.tone === 'good' ? ['trending-down', '#4ade80'] : insight.tone === 'bad' ? ['trending-up', '#fb923c'] : ['swap-horizontal', '#a78bfa']
      case 'rise':
        return ['trending-up', '#fb923c']
      case 'drop':
        return ['trending-down', '#4ade80']
      case 'noSpend':
        return ['leaf-outline', '#4ade80']
      case 'fixed':
        return ['repeat', '#a78bfa']
      default:
        return ['calendar-outline', '#a78bfa']
    }
  })()
  return (
    <View style={[styles.iconCircle, { backgroundColor: color + '24' }]}>
      <Ionicons name={name} size={16} color={color} />
    </View>
  )
}

/** "Lo que notamos": tarjetas que se deslizan de costado, cada una con su dato y, si aplica, el acceso al detalle. */
export function InsightsCarousel({ insights, onOpenCategory, onOpenHabits }: {
  insights: Insight[]
  onOpenCategory: (key: string) => void
  onOpenHabits: () => void
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      {insights.map(insight => (
        <GlassCard key={insight.id} style={styles.card}>
          <View style={styles.header}>
            <InsightIcon insight={insight} />
            <Text style={styles.kicker}>{insight.kicker}</Text>
          </View>
          <Text style={styles.title}>{insight.title}</Text>
          <Text style={styles.body}>{insight.body}</Text>
          {insight.categoryKey ? (
            <TouchableOpacity onPress={() => onOpenCategory(insight.categoryKey!)} hitSlop={8} style={styles.linkWrap}>
              <Text style={styles.link}>Ver {insight.categoryName ?? 'categoría'} →</Text>
            </TouchableOpacity>
          ) : insight.kind === 'weekend' || insight.kind === 'fixed' ? (
            <TouchableOpacity onPress={onOpenHabits} hitSlop={8} style={styles.linkWrap}>
              <Text style={styles.link}>Ver hábitos →</Text>
            </TouchableOpacity>
          ) : null}
        </GlassCard>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -12 },
  content: { gap: 10, paddingHorizontal: 12 },
  card: { width: 248, padding: 14, gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  kicker: { color: '#9ca3af', fontSize: 10, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase' },
  title: { color: '#ffffff', fontSize: 15, fontWeight: '700', lineHeight: 19 },
  body: { color: '#9ca3af', fontSize: 12, lineHeight: 17 },
  linkWrap: { marginTop: 'auto', paddingTop: 2 },
  link: { color: '#c4b5fd', fontSize: 12, fontWeight: '600' },
})
