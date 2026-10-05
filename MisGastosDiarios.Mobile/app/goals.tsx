import { useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { GradientIcon } from '@/components/GradientIcon'
import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { GoalCard } from '@/features/goals/components/GoalCard'
import { GoalFormModal } from '@/features/goals/components/GoalFormModal'
import { useSavingsGoals } from '@/features/goals/hooks/useSavingsGoals'
import { SavingsGoal } from '@/features/goals/types'
import { formatMoney } from '@/features/goals/utils'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

/** Metas de ahorro (carro, depa, viaje…) con lo que lleva ahorrado cada una. El analista IA también las ve. */
export default function GoalsScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { localCurrency } = useUserSettings()
  const { data: goals, isLoading, error } = useSavingsGoals()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<SavingsGoal | undefined>(undefined)

  const symbol = currencySymbol(localCurrency)
  const totalSaved = goals.reduce((sum, g) => sum + g.savedAmount, 0)
  const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0)

  function openCreate() {
    setEditing(undefined)
    setFormOpen(true)
  }

  function openEdit(goal: SavingsGoal) {
    setEditing(goal)
    setFormOpen(true)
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
        <Text style={styles.headerTitle}>Metas</Text>
        <TouchableOpacity onPress={openCreate} style={styles.addBtn} activeOpacity={0.8}>
          <Ionicons name="add" size={16} color="#ffffff" />
          <Text style={styles.addBtnText}>Agregar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}>
        {goals.length > 0 && (
          <LinearGradient
            colors={['#20458a', 'rgba(16,25,64,0.5)', 'rgba(13,20,44,0)', 'rgba(13,20,44,0)', 'rgba(41,24,67,0.5)', '#3a184c']}
            locations={[0, 0.15, 0.30, 0.70, 0.95, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.summaryCard}
          >
            <View style={styles.flex}>
              <Text style={styles.summaryLabel}>Ahorrado en tus metas</Text>
              <Text style={styles.summaryAmount}>{symbol}{formatMoney(totalSaved)}</Text>
              <Text style={styles.summaryHint}>de {symbol}{formatMoney(totalTarget)}</Text>
            </View>
            <View style={styles.summaryIconCircle}>
              <GradientIcon name="flag-outline" size={28} />
            </View>
          </LinearGradient>
        )}

        {isLoading && goals.length === 0 ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#a78bfa" />
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : goals.length === 0 ? (
          <View style={styles.centered}>
            <View style={styles.emptyIcon}>
              <GradientIcon name="flag-outline" size={34} />
            </View>
            <Text style={styles.emptyText}>Todavía no tienes metas</Text>
            <Text style={styles.emptyHint}>
              Agrega para qué estás ahorrando (un carro, un depa, un viaje) y cuánto llevas. El analista IA las
              usa para decirte cuánto ahorrar al mes y si te conviene un gasto.
            </Text>
            <TouchableOpacity onPress={openCreate} style={styles.emptyBtn} activeOpacity={0.8}>
              <Text style={styles.emptyBtnText}>Crear mi primera meta</Text>
            </TouchableOpacity>
          </View>
        ) : (
          goals.map(goal => (
            <GoalCard key={goal.id} goal={goal} localCurrency={localCurrency} onPress={() => openEdit(goal)} />
          ))
        )}
      </ScrollView>

      <GoalFormModal
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        localCurrency={localCurrency}
        goal={editing}
      />
    </LinearGradient>
  )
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0A84FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  addBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  scrollContent: { padding: 12 },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#3730a366',
    overflow: 'hidden',
  },
  summaryLabel: { color: '#9ca3af', fontSize: 12, marginBottom: 4 },
  summaryAmount: { color: '#c4b5fd', fontSize: 28, fontWeight: '700' },
  summaryHint: { color: '#9ca3af', fontSize: 13, marginTop: 2 },
  summaryIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 8 },
  errorText: { color: '#f87171', fontSize: 14, textAlign: 'center' },
  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyText: { color: '#e5e7eb', fontSize: 15, fontWeight: '600' },
  emptyHint: { color: '#6b7280', fontSize: 13, textAlign: 'center', lineHeight: 19 },
  emptyBtn: {
    marginTop: 12,
    backgroundColor: '#0A84FF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
  },
  emptyBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
})
