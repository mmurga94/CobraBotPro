import React, { useCallback, useMemo, useState } from 'react'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { GradientIcon } from '@/components/GradientIcon'
import { SegmentedControl } from '@/features/analysis/components/Choices'
import { HabitsView } from '@/features/analysis/components/HabitsView'
import { SummaryView } from '@/features/analysis/components/SummaryView'
import { TrendsView } from '@/features/analysis/components/TrendsView'
import { useExpenseHistory } from '@/features/analysis/hooks/useExpenseHistory'
import { toAnalysisExpenses } from '@/features/analysis/utils/analytics'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

type AnalysisView = 'summary' | 'trends' | 'habits'

export default function AnalyzeScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const [view, setView] = useState<AnalysisView>('summary')
  const { localCurrency } = useUserSettings()
  const history = useExpenseHistory()

  // La historia (13 meses) se revalida al volver al tab, como el resto de las pantallas: editar o
  // borrar un gasto en Gastos no avisa a nadie.
  useFocusEffect(useCallback(() => { history.refetch() }, [history.refetch]))

  const today = toLocalIsoDate(new Date())
  const analysis = useMemo(() => toAnalysisExpenses(history.data, localCurrency), [history.data, localCurrency])
  const summaryHistory = useMemo(
    () => ({ items: analysis.items, from: history.from, loaded: history.loaded }),
    [analysis, history.from, history.loaded],
  )

  const openCategory = useCallback(
    (key: string) => router.push({ pathname: '/category-analysis', params: { key } }),
    [router],
  )

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={[styles.safeArea, { paddingTop: insets.top, paddingBottom: 84 }]}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Analista IA */}
          <TouchableOpacity onPress={() => router.push('/analyst')} activeOpacity={0.85}>
            <LinearGradient
              colors={['#20458a', 'rgba(16,25,64,0.5)', 'rgba(13,20,44,0)', 'rgba(13,20,44,0)', 'rgba(41,24,67,0.5)', '#3a184c']}
              locations={[0, 0.15, 0.30, 0.70, 0.95, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.analystCard}
            >
              <View style={styles.analystIconCircle}>
                <GradientIcon name="sparkles-outline" size={18} />
              </View>
              <View style={styles.analystTextWrap}>
                <Text style={styles.analystTitle}>Analista IA</Text>
                <Text style={styles.analystSubtitle}>Pregúntale cómo mejorar tus gastos o ahorrar</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#a78bfa" />
            </LinearGradient>
          </TouchableOpacity>

          <SegmentedControl
            options={[
              { value: 'summary', label: 'Resumen' },
              { value: 'trends', label: 'Tendencias' },
              { value: 'habits', label: 'Hábitos' },
            ]}
            value={view}
            onChange={setView}
          />

          {view === 'summary' && (
            <SummaryView
              localCurrency={localCurrency}
              today={today}
              history={summaryHistory}
              onOpenCategory={openCategory}
              onOpenHabits={() => setView('habits')}
            />
          )}
          {view === 'trends' && (
            <TrendsView
              localCurrency={localCurrency}
              today={today}
              items={analysis.items}
              unknownCount={analysis.unknownCount}
              loaded={history.loaded}
              onOpenCategory={openCategory}
            />
          )}
          {view === 'habits' && (
            <HabitsView
              localCurrency={localCurrency}
              today={today}
              items={analysis.items}
              loaded={history.loaded}
              onOpenCategory={openCategory}
            />
          )}

          {!history.loaded && history.error && view !== 'summary' && (
            <Text style={styles.errorText}>{history.error}</Text>
          )}
        </ScrollView>
      </View>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 32, gap: 12 },
  analystCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#3730a366',
    overflow: 'hidden',
  },
  analystIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  analystTextWrap: { flex: 1 },
  analystTitle: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  analystSubtitle: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
  errorText: { color: '#f87171', fontSize: 14, textAlign: 'center' },
})
