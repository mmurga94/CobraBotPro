import { Ionicons } from '@expo/vector-icons'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { cardStyles, GlassCard, GradientAmount, HighlightCard, Separator } from '@/features/analysis/components/AnalysisCards'
import { DeltaBadge } from '@/features/analysis/components/DeltaBadge'
import { DonutChart } from '@/features/analysis/components/DonutChart'
import { InsightsCarousel } from '@/features/analysis/components/InsightsCarousel'
import { Insight } from '@/features/analysis/types'
import { money, percent } from '@/features/analysis/utils/format'
import { capitalize, daysInMonth, monthName, monthShort } from '@/features/analysis/utils/labels'
import { BudgetCard, BudgetCardRow, BudgetSummaryCard } from '@/features/budgets/components/BudgetCards'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { formatMoney } from '@/features/goals/utils'
import { primaryGoal } from './answers'
import { DEMO_MONTH } from './demoData'
import { DemoBadge, PrimaryButton } from './OnboardingUI'
import { OnboardingGoal } from './onboardingStorage'

// "Tu mes": cómo se ven Analizar y Presupuesto, con las mismas tarjetas del app y datos de ejemplo. Lleva las
// comparaciones del Resumen: contra el mes pasado al mismo día, lo que se gastó todo el mes pasado, a cuánto se
// llega a este ritmo y cada categoría contra el mes pasado.

const SUBTITLE: Record<OnboardingGoal, string> = {
  auto: 'Y sin anotar nada: todo esto se arma solo con tus consumos.',
  track: 'Así vas a ver, sin esfuerzo, en qué se te va la plata.',
  month: 'Así vas a saber cada día cuánto llevas gastado, sin sustos a fin de mes.',
  save: 'Así vas a ver dónde puedes recortar para empezar a ahorrar.',
}

interface Props {
  currency: string
  goals: OnboardingGoal[]
  onNext: () => void
}

function SectionHeading({ icon, title }: { icon: keyof typeof Ionicons.glyphMap; title: string }) {
  return (
    <View style={styles.sectionHeading}>
      <Ionicons name={icon} size={16} color="#4ade80" />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  )
}

export function OnboardingMonthPreview({ currency, goals, onNext }: Props) {
  const goal = primaryGoal(goals)
  const now = new Date()
  const today = toLocalIsoDate(now)
  const previousMonth = toLocalIsoDate(new Date(now.getFullYear(), now.getMonth() - 1, 1))
  const day = now.getDate()
  const symbol = currencySymbol(currency)
  const thisName = monthName(today)
  const previousName = monthName(previousMonth)
  const change = DEMO_MONTH.spent / DEMO_MONTH.previousAtThisPoint - 1
  const closingDiff = DEMO_MONTH.previousTotal - DEMO_MONTH.projection
  const compareLabel = `vs ${monthShort(previousMonth)} al día ${day}`
  const [rise, drop] = [
    DEMO_MONTH.byCategory.reduce((a, b) => (b.change > a.change ? b : a)),
    DEMO_MONTH.byCategory.reduce((a, b) => (b.change < a.change ? b : a)),
  ]
  const insights: Insight[] = [
    demoInsight('demo-pace', 'Pace', 'Good', 'Ritmo del mes',
      `Vas ${percent(change)} por debajo de ${previousName}`,
      `Al día ${day} llevas ${money(DEMO_MONTH.spent, currency)}; en ${previousName} a esta altura llevabas ${money(DEMO_MONTH.previousAtThisPoint, currency)}.`),
    demoInsight('demo-rise', 'Rise', 'Bad', 'Subió',
      `${rise.name} subió ${percent(rise.change)}`,
      `Van ${money(rise.value, currency)} este mes; a esta altura de ${previousName} llevabas ${money(rise.value / (1 + rise.change), currency)}.`),
    demoInsight('demo-drop', 'Drop', 'Good', 'Bajó',
      `${drop.name} bajó ${percent(drop.change)}`,
      `Van ${money(drop.value, currency)} este mes; a esta altura de ${previousName} llevabas ${money(drop.value / (1 + drop.change), currency)}.`),
  ]
  const { categoryBudget } = DEMO_MONTH

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <DemoBadge />
          <Text style={styles.title}>Y ves cómo va tu mes</Text>
          {goal && <Text style={styles.subtitle}>{SUBTITLE[goal]}</Text>}
        </View>

        <SectionHeading icon="stats-chart-outline" title="Análisis" />
        <HighlightCard>
          <View style={styles.totalHeader}>
            <Text style={cardStyles.label}>Total de gastos · día {day} de {daysInMonth(today)}</Text>
            <DeltaBadge size="md" change={change} suffix={`vs ${monthShort(previousMonth)}`} />
          </View>
          <GradientAmount gradientId="onboardingTotalGrad" symbol={symbol} value={formatMoney(DEMO_MONTH.spent)} />
          <Separator />
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={cardStyles.smallLabel}>{capitalize(previousName)} a esta altura</Text>
              <Text style={cardStyles.statValue}>{money(DEMO_MONTH.previousAtThisPoint, currency)}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={cardStyles.smallLabel}>Todo {previousName}</Text>
              <Text style={cardStyles.statValue}>{money(DEMO_MONTH.previousTotal, currency)}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={cardStyles.smallLabel}>Proyección al cierre</Text>
              <Text style={cardStyles.statValue}>~{money(DEMO_MONTH.projection, currency)}</Text>
            </View>
          </View>
          <View style={styles.pace}>
            <Ionicons name="trending-down" size={16} color="#4ade80" />
            <Text style={styles.paceText}>
              A este ritmo cierras {thisName} con unos {money(DEMO_MONTH.projection, currency)}:{' '}
              {money(closingDiff, currency)} menos que en {previousName}.
            </Text>
          </View>
        </HighlightCard>

        <SectionHeading icon="sparkles-outline" title="Lo que notamos" />
        <InsightsCarousel insights={insights} onOpenCategory={() => {}} onOpenHabits={() => {}} />

        <DonutChart
          slices={DEMO_MONTH.byCategory}
          centerTop={`${symbol}${Math.round(DEMO_MONTH.spent).toLocaleString('es-MX')}`}
          centerBottom={`${DEMO_MONTH.byCategory.length} categorías`}
        />
        <GlassCard>
          {DEMO_MONTH.byCategory.map((category, i) => {
            const pct = (category.value / DEMO_MONTH.spent) * 100
            return (
              <View key={category.name} style={[styles.catRow, i > 0 && cardStyles.rowBorder]}>
                <View style={styles.catTop}>
                  <CategoryIcon icon={category.icon} color={category.color} size={34} />
                  <View style={styles.catMiddle}>
                    <Text style={cardStyles.name} numberOfLines={1}>{category.name}</Text>
                    <View style={styles.deltaRow}>
                      <DeltaBadge change={category.change} />
                      <Text style={styles.deltaLabel} numberOfLines={1}>{compareLabel}</Text>
                    </View>
                  </View>
                  <View style={styles.catRight}>
                    <Text style={cardStyles.amount}>{money(category.value, currency)}</Text>
                    <Text style={styles.pct}>{pct.toFixed(1)}%</Text>
                  </View>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: category.color }]} />
                </View>
              </View>
            )
          })}
        </GlassCard>

        <BudgetSummaryCard spent={DEMO_MONTH.spent} budgeted={DEMO_MONTH.budget} hasUnknown={false} localCurrency={currency} />
        <BudgetCard position="only">
          <BudgetCardRow
            icon={categoryBudget.icon}
            color={categoryBudget.color}
            name={categoryBudget.name}
            spent={{ total: categoryBudget.spent, hasUnknown: false }}
            total={categoryBudget.amount}
            symbol={symbol}
          />
        </BudgetCard>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label="Continuar" onPress={onNext} />
      </View>
    </View>
  )
}

function demoInsight(id: string, kind: Insight['kind'], tone: Insight['tone'], kicker: string, title: string, body: string): Insight {
  // Sin categoría: en la demo no hay a dónde llevar el "Ver categoría".
  return { id, kind, tone, kicker, title, body, categoryKey: null, categoryName: null, color: null, icon: null }
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 12, paddingBottom: 24, gap: 12 },
  header: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 4, paddingBottom: 4 },
  title: { color: '#f9fafb', fontSize: 24, lineHeight: 30, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  subtitle: { color: '#86efac', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingHorizontal: 2 },
  sectionTitle: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  totalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statsRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, gap: 2 },
  pace: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12 },
  paceText: { flex: 1, color: '#86efac', fontSize: 13, lineHeight: 18, fontWeight: '600' },
  catRow: { paddingVertical: 12, paddingHorizontal: 12, gap: 8 },
  catTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catMiddle: { flex: 1, minWidth: 0, gap: 3 },
  deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  deltaLabel: { color: '#6b7280', fontSize: 11, flexShrink: 1 },
  catRight: { alignItems: 'flex-end', gap: 3, flexShrink: 0 },
  pct: { color: '#6b7280', fontSize: 11 },
  progressTrack: { height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  progressFill: { height: 3, borderRadius: 2 },
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
})
