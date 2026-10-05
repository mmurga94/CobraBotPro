import { Ionicons } from '@expo/vector-icons'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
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
import { ConfirmDialog } from '@/features/expenses/components/ConfirmDialog'
import { cardStyles, currencySymbol, formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { goalsApi } from '../api/goalsApi'
import { notifyGoalsChanged } from '../goalsStore'
import { SavingsGoal } from '../types'

interface Props {
  visible: boolean
  onClose: () => void
  localCurrency: string
  /** Si se pasa, el modal edita esta meta. */
  goal?: SavingsGoal
}

function parseAmount(value: string): number {
  return parseFloat(value.replace(',', '.'))
}

/** Un año desde hoy: punto de partida razonable al elegir la fecha objetivo. */
function inOneYear(): string {
  const date = new Date()
  date.setFullYear(date.getFullYear() + 1)
  return toLocalIsoDate(date)
}

export function GoalFormModal({ visible, onClose, localCurrency, goal }: Props) {
  const isEdit = !!goal
  const symbol = currencySymbol(localCurrency)
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [saved, setSaved] = useState('')
  const [deposit, setDeposit] = useState('')
  const [targetDate, setTargetDate] = useState<string | null>(null)
  const [pickerVisible, setPickerVisible] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false)

  // Cada vez que se abre: datos de la meta a editar, o un alta vacía.
  useEffect(() => {
    if (!visible) return
    setName(goal?.name ?? '')
    setTarget(goal ? String(goal.targetAmount) : '')
    setSaved(goal ? String(goal.savedAmount) : '')
    setDeposit('')
    setTargetDate(goal?.targetDate ? goal.targetDate.slice(0, 10) : null)
    setPickerVisible(false)
    setError(null)
  }, [visible, goal])

  const parsedTarget = parseAmount(target)
  const parsedSaved = saved.trim() === '' ? 0 : parseAmount(saved)
  const parsedDeposit = parseAmount(deposit)
  const canSave = name.trim().length > 0 && parsedTarget > 0 && parsedSaved >= 0 && !isSaving

  // "Sumar" agrega lo que ahorró ahora a lo que ya llevaba: es lo que más se hace con una meta.
  function addDeposit() {
    if (!(parsedDeposit > 0)) return
    setSaved(String(Math.round(((isNaN(parsedSaved) ? 0 : parsedSaved) + parsedDeposit) * 100) / 100))
    setDeposit('')
  }

  async function handleSave() {
    if (!canSave) return
    setIsSaving(true)
    setError(null)
    try {
      const dto = {
        name: name.trim(),
        targetAmount: parsedTarget,
        savedAmount: parsedSaved,
        targetDate: targetDate ? new Date(targetDate + 'T00:00:00').toISOString() : null,
      }
      if (isEdit) await goalsApi.updateGoal(goal.id, dto)
      else await goalsApi.createGoal(dto)
      notifyGoalsChanged()
      onClose()
    } catch {
      setError('No se pudo guardar la meta. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (!goal) return
    setConfirmDeleteVisible(false)
    setIsSaving(true)
    try {
      await goalsApi.deleteGoal(goal.id)
      notifyGoalsChanged()
      onClose()
    } catch {
      setError('No se pudo eliminar la meta. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.header}>
            <Text style={styles.title}>{isEdit ? 'Editar meta' : 'Nueva meta'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            <View style={cardStyles.cardCurrent}>
              <View style={cardStyles.cardContent}>
                <Text style={cardStyles.cardLabel}>¿Para qué ahorras?</Text>
                <View style={cardStyles.inputWithIcon}>
                  <TextInput
                    style={[cardStyles.cardLargeInput, cardStyles.inputWithPencilField]}
                    value={name}
                    onChangeText={setName}
                    placeholder="Ej. Carro, Depa, Viaje"
                    placeholderTextColor="#6b7280"
                    maxLength={100}
                  />
                  <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
                </View>

                <Text style={[cardStyles.cardLabel, { marginTop: 6 }]}>Meta</Text>
                <View style={cardStyles.amountRow}>
                  <Text style={cardStyles.amountSymbol}>{symbol}</Text>
                  <TextInput
                    style={[cardStyles.cardLargeInput, cardStyles.amountInput, cardStyles.amountInputField]}
                    value={target}
                    onChangeText={setTarget}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor="#6b728055"
                  />
                  <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
                </View>

                <Text style={[cardStyles.cardLabel, { marginTop: 6 }]}>Llevo ahorrado</Text>
                <View style={cardStyles.amountRow}>
                  <Text style={cardStyles.amountSymbol}>{symbol}</Text>
                  <TextInput
                    style={[cardStyles.cardLargeInput, cardStyles.amountInput, cardStyles.amountInputField]}
                    value={saved}
                    onChangeText={setSaved}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor="#6b728055"
                  />
                  <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
                </View>

                {isEdit && (
                  <View style={styles.depositRow}>
                    <TextInput
                      style={styles.depositInput}
                      value={deposit}
                      onChangeText={setDeposit}
                      keyboardType="decimal-pad"
                      placeholder={`Sumar ahorro (${symbol})`}
                      placeholderTextColor="#6b7280"
                      onSubmitEditing={addDeposit}
                    />
                    <TouchableOpacity
                      style={[styles.depositBtn, !(parsedDeposit > 0) && styles.depositBtnDisabled]}
                      onPress={addDeposit}
                      disabled={!(parsedDeposit > 0)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="add" size={16} color="#a78bfa" />
                      <Text style={styles.depositBtnText}>Sumar</Text>
                    </TouchableOpacity>
                  </View>
                )}

                <Text style={[cardStyles.cardLabel, { marginTop: 10 }]}>Fecha objetivo (opcional)</Text>
                {targetDate ? (
                  <View style={styles.dateRow}>
                    <TouchableOpacity onPress={() => setPickerVisible(true)} style={cardStyles.dateChip}>
                      <Ionicons name="calendar-outline" size={11} color="#6E727D" />
                      <Text style={cardStyles.dateChipText}>{formatLongDate(targetDate)}</Text>
                      <Ionicons name="chevron-down" size={10} color="#6E727D" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => { setTargetDate(null); setPickerVisible(false) }}
                      style={styles.clearDateBtn}
                    >
                      <Text style={styles.clearDateText}>Quitar</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={() => { setTargetDate(inOneYear()); setPickerVisible(true) }}
                    style={[cardStyles.dateChip, styles.addDateChip]}
                  >
                    <Ionicons name="calendar-outline" size={11} color="#6E727D" />
                    <Text style={cardStyles.dateChipText}>Agregar fecha</Text>
                  </TouchableOpacity>
                )}

                {pickerVisible && targetDate && (
                  <DateTimePicker
                    value={new Date(targetDate + 'T00:00:00')}
                    mode="date"
                    minimumDate={new Date()}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    themeVariant="dark"
                    textColor="#ffffff"
                    onChange={(_: DateTimePickerEvent, selected?: Date) => {
                      if (Platform.OS === 'android') setPickerVisible(false)
                      if (selected) setTargetDate(toLocalIsoDate(selected))
                    }}
                  />
                )}
                {pickerVisible && Platform.OS === 'ios' && (
                  <TouchableOpacity onPress={() => setPickerVisible(false)} style={cardStyles.dateConfirmBtn}>
                    <Text style={cardStyles.dateConfirmText}>Listo</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <Text style={styles.hint}>
              El analista IA ve tus metas: las usa para decirte cuánto ahorrar al mes y si te conviene un gasto.
            </Text>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={[styles.submitBtn, !canSave && styles.submitBtnDisabled]}
              onPress={handleSave}
              disabled={!canSave}
            >
              {isSaving
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={styles.submitBtnText}>{isEdit ? 'Guardar cambios' : 'Crear meta'}</Text>}
            </TouchableOpacity>

            {isEdit && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => setConfirmDeleteVisible(true)}
                disabled={isSaving}
                activeOpacity={0.7}
              >
                <Ionicons name="trash-outline" size={16} color="#f87171" />
                <Text style={styles.deleteBtnText}>Eliminar meta</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        <ConfirmDialog
          visible={confirmDeleteVisible}
          onClose={() => setConfirmDeleteVisible(false)}
          icon="trash-outline"
          variant="danger"
          title="Eliminar meta"
          message={goal ? `¿Eliminar "${goal.name}"?` : undefined}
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

  depositRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  depositInput: {
    flex: 1,
    color: '#e5e7eb',
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
  },
  depositBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  depositBtnDisabled: { opacity: 0.5 },
  depositBtnText: { color: '#a78bfa', fontSize: 13, fontWeight: '600' },

  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  addDateChip: { alignSelf: 'flex-start' },
  clearDateBtn: { paddingVertical: 4 },
  clearDateText: { color: '#9ca3af', fontSize: 12, fontWeight: '600' },

  hint: { color: '#6b7280', fontSize: 12, lineHeight: 17, marginTop: 12, textAlign: 'center' },
  errorText: { color: '#f87171', fontSize: 13, marginTop: 12, textAlign: 'center' },
  submitBtn: {
    backgroundColor: '#0A84FF',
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
