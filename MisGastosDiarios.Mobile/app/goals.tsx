import { useCallback, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useRouter } from 'expo-router'
import { GradientIcon } from '@/components/GradientIcon'
import { GoalCard } from '@/features/goals/components/GoalCard'
import { GoalFormModal } from '@/features/goals/components/GoalFormModal'
import { useSavingsGoals } from '@/features/goals/hooks/useSavingsGoals'
import { SavingsGoal } from '@/features/goals/types'
import { InitialSavingsModal } from '@/features/savings/components/InitialSavingsModal'
import { SavingsCard } from '@/features/savings/components/SavingsCard'
import { useSavings } from '@/features/savings/hooks/useSavings'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

/**
 * Ahorro total (ahorro inicial + ingresos − gastos) y metas de ahorro (carro, depa, viaje…) con lo que
 * lleva cada una. El analista IA también ve las dos cosas.
 */
export default function GoalsScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { localCurrency } = useUserSettings()
  const { data: goals, isLoading, error, refetch: refetchGoals } = useSavingsGoals()
  const { data: savings, refetch: refetchSavings } = useSavings()
  const [formOpen, setFormOpen] = useState(false)
  const [savingsOpen, setSavingsOpen] = useState(false)
  const [editing, setEditing] = useState<SavingsGoal | undefined>(undefined)

  // Al volver de registrar gastos o ingresos en otra pantalla, el total cambia.
  useFocusEffect(useCallback(() => {
    refetchSavings()
    refetchGoals()
  }, [refetchSavings, refetchGoals]))

  const goalsSaved = goals.reduce((sum, g) => sum + g.savedAmount, 0)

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
        <Text style={styles.headerTitle}>Ahorro y metas</Text>
        <TouchableOpacity onPress={openCreate} style={styles.addBtn} activeOpacity={0.8}>
          <Ionicons name="add" size={16} color="#ffffff" />
          <Text style={styles.addBtnText}>Meta</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}>
        <SavingsCard
          savings={savings}
          localCurrency={localCurrency}
          goalsSaved={goalsSaved}
          onEdit={() => setSavingsOpen(true)}
        />

        <Text style={styles.sectionTitle}>Mis metas</Text>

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

      <InitialSavingsModal
        visible={savingsOpen}
        onClose={() => setSavingsOpen(false)}
        onSaved={refetchSavings}
        localCurrency={localCurrency}
        savings={savings}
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
  sectionTitle: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginBottom: 8, marginLeft: 2 },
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
