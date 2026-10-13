import { Ionicons } from '@expo/vector-icons'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { cardStyles, GradientAmount, HighlightCard, Separator } from '@/features/analysis/components/AnalysisCards'
import { DeltaBadge } from '@/features/analysis/components/DeltaBadge'
import { DonutChart } from '@/features/analysis/components/DonutChart'
import { InsightsCarousel } from '@/features/analysis/components/InsightsCarousel'
import { Insight } from '@/features/analysis/types'
import { money, percent } from '@/features/analysis/utils/format'
import { capitalize, daysInMonth, monthName, monthShort } from '@/features/analysis/utils/labels'
import { BudgetCard, BudgetCardRow, BudgetSummaryCard } from '@/features/budgets/components/BudgetCards'
import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { formatMoney } from '@/features/goals/utils'
import { primaryGoal } from './answers'
import { DEMO_MONTH } from './demoData'
import { DemoBadge, PrimaryButton } from './OnboardingUI'
import { OnboardingGoal } from './onboardingStorage'

// "Tu mes": cómo se ven Analizar y Presupuesto, con las mismas tarjetas del app y datos de ejemplo.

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
  const change = DEMO_MONTH.spent / DEMO_MONTH.previousAtThisPoint - 1
  const insight: Insight = {
    id: 'demo-pace',
    kind: 'Pace',
    tone: 'Good',
    kicker: 'Ritmo del mes',
    title: `Vas ${percent(change)} por debajo de ${monthName(previousMonth)}`,
    body: `Si sigues así, cierras ${monthName(today)} con unos ${money(DEMO_MONTH.projection, currency)}.`,
    categoryKey: null,
    categoryName: null,
    color: null,
    icon: null,
  }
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
              <Text style={cardStyles.smallLabel}>Proyección al cierre</Text>
              <Text style={cardStyles.statValue}>~{money(DEMO_MONTH.projection, currency)}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={cardStyles.smallLabel}>{capitalize(monthName(previousMonth))} a esta altura</Text>
              <Text style={cardStyles.statValue}>{money(DEMO_MONTH.previousAtThisPoint, currency)}</Text>
            </View>
          </View>
        </HighlightCard>
        <DonutChart
          slices={DEMO_MONTH.byCategory}
          centerTop={`${symbol}${Math.round(DEMO_MONTH.spent).toLocaleString('es-MX')}`}
          centerBottom={`${DEMO_MONTH.byCategory.length} categorías`}
        />
        <InsightsCarousel insights={[insight]} onOpenCategory={() => {}} onOpenHabits={() => {}} />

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
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
})
