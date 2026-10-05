import { useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { GradientIcon } from '@/components/GradientIcon'
import { PaymentMethodFormModal } from '@/features/expenses/components/PaymentMethodFormModal'
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_TYPE_LABELS } from '@/features/expenses/constants/paymentMethods'
import { usePaymentMethods } from '@/features/expenses/hooks/usePaymentMethods'
import { PaymentMethod } from '@/features/expenses/types'

/** Medios de pago del usuario: los de los correos del banco aparecen solos y acá se renombran o corrigen. */
export default function PaymentMethodsScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const paymentMethods = usePaymentMethods()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<PaymentMethod | undefined>(undefined)

  function openCreate() {
    setEditing(undefined)
    setFormOpen(true)
  }

  function openEdit(paymentMethod: PaymentMethod) {
    setEditing(paymentMethod)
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
        <Text style={styles.headerTitle}>Medios de pago</Text>
        <TouchableOpacity onPress={openCreate} style={styles.addBtn} activeOpacity={0.8}>
          <Ionicons name="add" size={16} color="#ffffff" />
          <Text style={styles.addBtnText}>Agregar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.hint}>
          <GradientIcon name="sparkles-outline" size={16} />
          <Text style={styles.hintText}>
            Las tarjetas y billeteras de los correos del banco se agregan solas. Tócalas para ponerles un nombre o
            corregir si son de crédito o de débito.
          </Text>
        </View>

        {/* Nunca viene vacía (el backend agrega Efectivo): vacía es que todavía está cargando. */}
        {paymentMethods.length === 0 ? (
          <View style={styles.centered}>
            <ActivityIndicator color="#a78bfa" />
          </View>
        ) : (
          <View style={styles.list}>
            {paymentMethods.map((m, index) => (
              <TouchableOpacity
                key={m.id}
                style={[styles.row, index > 0 && styles.rowDivider]}
                onPress={() => openEdit(m)}
                activeOpacity={0.7}
              >
                <View style={styles.iconCircle}>
                  <Ionicons name={PAYMENT_METHOD_ICONS[m.type]} size={18} color="#a78bfa" />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.name} numberOfLines={1}>{m.name}</Text>
                  <Text style={styles.typeLabel}>{PAYMENT_METHOD_TYPE_LABELS[m.type]}</Text>
                </View>
                <GradientIcon name="chevron-forward" size={14} />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <PaymentMethodFormModal visible={formOpen} onClose={() => setFormOpen(false)} paymentMethod={editing} />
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
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  list: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.04)',
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  rowDivider: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { color: '#f9fafb', fontSize: 14, fontWeight: '600' },
  typeLabel: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
})
