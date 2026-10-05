import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { paymentMethodsApi } from '../api/paymentMethodsApi'
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_TYPES, PAYMENT_METHOD_TYPE_LABELS } from '../constants/paymentMethods'
import { refetchPaymentMethods } from '../hooks/usePaymentMethods'
import { PaymentMethod, PaymentMethodType } from '../types'
import { ConfirmDialog } from './ConfirmDialog'
import { cardStyles } from './ExpenseCardFields'

interface Props {
  visible: boolean
  onClose: () => void
  /** Si se pasa, el modal edita este medio de pago. */
  paymentMethod?: PaymentMethod
}

export function PaymentMethodFormModal({ visible, onClose, paymentMethod }: Props) {
  const isEdit = !!paymentMethod
  // Efectivo siempre tiene que estar entre las opciones: se puede renombrar, pero no cambiarle el tipo ni borrarlo.
  const isCash = paymentMethod?.type === 'Cash'
  const [name, setName] = useState('')
  const [type, setType] = useState<PaymentMethodType>('CreditCard')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false)

  useEffect(() => {
    if (!visible) return
    setName(paymentMethod?.name ?? '')
    setType(paymentMethod?.type ?? 'CreditCard')
    setError(null)
  }, [visible, paymentMethod])

  const canSave = name.trim().length > 0 && !isSaving

  async function handleSave() {
    if (!canSave) return
    setIsSaving(true)
    setError(null)
    try {
      const dto = { name: name.trim(), type }
      if (isEdit) await paymentMethodsApi.updatePaymentMethod(paymentMethod.id, dto)
      else await paymentMethodsApi.createPaymentMethod(dto)
      refetchPaymentMethods()
      onClose()
    } catch {
      setError('No se pudo guardar el medio de pago. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (!paymentMethod) return
    setConfirmDeleteVisible(false)
    setIsSaving(true)
    try {
      await paymentMethodsApi.deletePaymentMethod(paymentMethod.id)
      refetchPaymentMethods()
      onClose()
    } catch {
      setError('No se pudo eliminar el medio de pago. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.header}>
            <Text style={styles.title}>{isEdit ? 'Editar medio de pago' : 'Nuevo medio de pago'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            <View style={cardStyles.cardCurrent}>
              <View style={cardStyles.cardContent}>
                <Text style={cardStyles.cardLabel}>Nombre</Text>
                <View style={cardStyles.inputWithIcon}>
                  <TextInput
                    style={[cardStyles.cardLargeInput, cardStyles.inputWithPencilField]}
                    value={name}
                    onChangeText={setName}
                    placeholder="Ej. Visa Interbank"
                    placeholderTextColor="#6b7280"
                    maxLength={100}
                  />
                  <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
                </View>

                {!isCash && (
                  <>
                    <Text style={[cardStyles.cardLabel, { marginTop: 10 }]}>Tipo</Text>
                    <View style={styles.typeGrid}>
                      {PAYMENT_METHOD_TYPES.map(t => {
                        const active = type === t
                        return (
                          <TouchableOpacity
                            key={t}
                            style={[styles.typeChip, active && styles.typeChipActive]}
                            onPress={() => setType(t)}
                            activeOpacity={0.7}
                          >
                            <Ionicons name={PAYMENT_METHOD_ICONS[t]} size={14} color={active ? '#a78bfa' : '#6b7280'} />
                            <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                              {PAYMENT_METHOD_TYPE_LABELS[t]}
                            </Text>
                          </TouchableOpacity>
                        )
                      })}
                    </View>
                  </>
                )}
              </View>
            </View>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={[styles.submitBtn, !canSave && styles.submitBtnDisabled]}
              onPress={handleSave}
              disabled={!canSave}
            >
              {isSaving
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={styles.submitBtnText}>{isEdit ? 'Guardar cambios' : 'Agregar'}</Text>}
            </TouchableOpacity>

            {isEdit && !isCash && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => setConfirmDeleteVisible(true)}
                disabled={isSaving}
                activeOpacity={0.7}
              >
                <Ionicons name="trash-outline" size={16} color="#f87171" />
                <Text style={styles.deleteBtnText}>Eliminar medio de pago</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        <ConfirmDialog
          visible={confirmDeleteVisible}
          onClose={() => setConfirmDeleteVisible(false)}
          icon="trash-outline"
          variant="danger"
          title="Eliminar medio de pago"
          message={paymentMethod ? `¿Eliminar "${paymentMethod.name}"? Los gastos que lo usaban quedan sin medio de pago.` : undefined}
          confirmLabel="Eliminar"
          onConfirm={() => void handleDelete()}
        />
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a111d' },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  closeBtn: { padding: 4 },
  closeBtnText: { color: '#9ca3af', fontSize: 18 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40 },

  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
  },
  typeChipActive: { borderColor: '#a78bfa66', backgroundColor: '#a78bfa1a' },
  typeChipText: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  typeChipTextActive: { color: '#c4b5fd' },

  errorText: { color: '#f87171', fontSize: 13, marginTop: 12, textAlign: 'center' },
  submitBtn: {
    backgroundColor: '#16a34a',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  submitBtnDisabled: { backgroundColor: '#374151' },
  submitBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    marginTop: 8,
  },
  deleteBtnText: { color: '#f87171', fontSize: 14, fontWeight: '600' },
})
