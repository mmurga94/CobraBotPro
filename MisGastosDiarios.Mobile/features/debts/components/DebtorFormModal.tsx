import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ConfirmDialog } from '@/features/expenses/components/ConfirmDialog'
import { cardStyles } from '@/features/expenses/components/ExpenseCardFields'
import { debtsApi } from '../api/debtsApi'
import { notifyDebtsChanged } from '../debtsStore'
import { Debtor } from '../types'
import { errorMessage } from '../utils'
import { formStyles } from './formStyles'

interface Props {
  visible: boolean
  onClose: () => void
  /** Si se pasa, el modal edita este deudor. */
  debtor?: Debtor
  /** Los nombres de sus deudores, para avisar antes de repetir uno (el backend no lo deja). */
  existingNames: string[]
  /** Con pagos registrados el backend no puede borrarlo: se avisa en vez de ofrecerlo. */
  hasPayments?: boolean
  /** Las deudas que se borran con él. */
  debtCount?: number
  /** Tras crearlo, con el deudor nuevo (para abrir su detalle). */
  onCreated?: (debtor: Debtor) => void
  /** Tras eliminarlo. */
  onDeleted?: () => void
}

// Los largos máximos de la base: más largo, el backend falla.
const NAME_MAX = 55
const PHONE_MAX = 20

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

export function DebtorFormModal({
  visible,
  onClose,
  debtor,
  existingNames,
  hasPayments = false,
  debtCount = 0,
  onCreated,
  onDeleted,
}: Props) {
  const isEdit = !!debtor
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false)

  // Cada vez que se abre: los datos del deudor a editar, o un alta vacía.
  useEffect(() => {
    if (!visible) return
    setName(debtor?.name ?? '')
    setPhone(debtor?.phone ?? '')
    setError(null)
    setConfirmDeleteVisible(false)
  }, [visible, debtor])

  const trimmedName = name.trim()
  const duplicated = trimmedName.length > 0 && existingNames.some(existing =>
    sameName(existing, trimmedName) && !(debtor && sameName(existing, debtor.name)))
  const canSave = trimmedName.length > 0 && !duplicated && !isSaving

  async function handleSave() {
    if (!canSave) return
    setIsSaving(true)
    setError(null)
    const dto = { name: trimmedName, phone: phone.trim() || null }
    try {
      if (debtor) {
        await debtsApi.updateDebtor(debtor.id, dto)
        notifyDebtsChanged()
        onClose()
        return
      }
      await debtsApi.createDebtor(dto)
      notifyDebtsChanged()
      // El backend no devuelve el id: se busca por el nombre, que no se repite.
      const created = await debtsApi.getDebtors()
        .then(debtors => debtors.find(d => d.name === dto.name))
        .catch(() => undefined)
      onClose()
      if (created) onCreated?.(created)
    } catch (e) {
      setError(errorMessage(e, 'No se pudo guardar. Intenta de nuevo.'))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (!debtor) return
    setConfirmDeleteVisible(false)
    setIsSaving(true)
    setError(null)
    try {
      await debtsApi.deleteDebtor(debtor.id)
      notifyDebtsChanged()
      onClose()
      onDeleted?.()
    } catch (e) {
      setError(errorMessage(e, 'No se pudo eliminar. Intenta de nuevo.'))
    } finally {
      setIsSaving(false)
    }
  }

  const deleteMessage = debtor
    ? debtCount > 0
      ? `¿Eliminar a ${debtor.name}? También se borra${debtCount === 1 ? ' su deuda' : `n sus ${debtCount} deudas`}.`
      : `¿Eliminar a ${debtor.name}?`
    : undefined

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={formStyles.safeArea}>
        <KeyboardAvoidingView style={formStyles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={formStyles.header}>
            <Text style={formStyles.title}>{isEdit ? 'Editar deudor' : 'Nuevo deudor'}</Text>
            <TouchableOpacity onPress={onClose} style={formStyles.closeBtn}>
              <Text style={formStyles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={formStyles.flex}
            contentContainerStyle={formStyles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={cardStyles.cardCurrent}>
              <View style={cardStyles.cardContent}>
                <Text style={cardStyles.cardLabel}>¿Quién te debe?</Text>
                <View style={cardStyles.inputWithIcon}>
                  <TextInput
                    style={[cardStyles.cardLargeInput, cardStyles.inputWithPencilField]}
                    value={name}
                    onChangeText={setName}
                    placeholder="Ej. Juan Pérez"
                    placeholderTextColor="#6b7280"
                    maxLength={NAME_MAX}
                    autoCapitalize="words"
                    autoFocus={!isEdit}
                  />
                  <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
                </View>
                {duplicated && <Text style={formStyles.fieldError}>Ya tienes a alguien con ese nombre.</Text>}

                <Text style={[cardStyles.cardLabel, { marginTop: 10 }]}>Teléfono (opcional)</Text>
                <TextInput
                  style={cardStyles.detailInput}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Ej. 987 654 321"
                  placeholderTextColor="#6b7280"
                  keyboardType="phone-pad"
                  maxLength={PHONE_MAX}
                />
              </View>
            </View>

            {!isEdit && (
              <Text style={formStyles.hint}>
                Después le agregas lo que te debe y vas registrando lo que te paga.
              </Text>
            )}

            {error && <Text style={formStyles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={[formStyles.submitBtn, !canSave && formStyles.submitBtnDisabled]}
              onPress={handleSave}
              disabled={!canSave}
            >
              {isSaving
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={formStyles.submitBtnText}>{isEdit ? 'Guardar cambios' : 'Agregar deudor'}</Text>}
            </TouchableOpacity>

            {isEdit && (
              <TouchableOpacity
                style={formStyles.deleteBtn}
                onPress={() => setConfirmDeleteVisible(true)}
                disabled={isSaving}
                activeOpacity={0.7}
              >
                <Ionicons name="trash-outline" size={16} color="#f87171" />
                <Text style={formStyles.deleteBtnText}>Eliminar deudor</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {hasPayments ? (
          <ConfirmDialog
            visible={confirmDeleteVisible}
            onClose={() => setConfirmDeleteVisible(false)}
            icon="information-circle-outline"
            variant="warning"
            title="No se puede eliminar"
            message={debtor ? `${debtor.name} tiene pagos registrados, así que no se puede eliminar.` : undefined}
            confirmLabel="Entendido"
          />
        ) : (
          <ConfirmDialog
            visible={confirmDeleteVisible}
            onClose={() => setConfirmDeleteVisible(false)}
            icon="trash-outline"
            variant="danger"
            title="Eliminar deudor"
            message={deleteMessage}
            confirmLabel="Eliminar"
            onConfirm={() => void handleDelete()}
          />
        )}
      </SafeAreaView>
    </Modal>
  )
}
