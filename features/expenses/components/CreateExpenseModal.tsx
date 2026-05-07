import { useState } from 'react'
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Switch,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useExpenseCategories } from '../hooks/useExpenseCategories'
import { useExpenseTags } from '../hooks/useExpenseTags'
import { useCreateExpense } from '../hooks/useCreateExpense'
import { CreateExpenseDto, BulkCreateExpenseItem } from '../types'
import { CategoryIcon } from './CategoryIcon'

interface Props {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
  localCurrency: string
}

function todayIso(): string {
  return new Date().toISOString().split('T')[0]
}

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setMonth(d.getMonth() + months)
  return d.toISOString().split('T')[0]
}

export function CreateExpenseModal({ visible, onClose, onSuccess, localCurrency }: Props) {
  const { categories } = useExpenseCategories()
  const tags = useExpenseTags()
  const { createExpense, bulkCreate, isLoading, error } = useCreateExpense()

  const [installments, setInstallments] = useState(false)
  const [numInstallments, setNumInstallments] = useState('3')
  const [currency, setCurrency] = useState(localCurrency)
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [detail, setDetail] = useState('')
  const [categoryId, setCategoryId] = useState<number | undefined>(undefined)
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([])
  const [date, setDate] = useState(todayIso())
  const [showDatePicker, setShowDatePicker] = useState(false)

  function resetForm() {
    setInstallments(false)
    setNumInstallments('3')
    setCurrency(localCurrency)
    setAmount('')
    setDescription('')
    setDetail('')
    setCategoryId(undefined)
    setSelectedTagIds([])
    setDate(todayIso())
  }

  function onDateChange(_: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') setShowDatePicker(false)
    if (selected) setDate(selected.toISOString().split('T')[0])
  }

  function toggleTag(id: number) {
    setSelectedTagIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id])
  }

  async function handleSubmit() {
    const parsedAmount = parseFloat(amount)
    if (!description.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return

    const baseDto: CreateExpenseDto = {
      amount: parsedAmount,
      description: description.trim(),
      date: new Date(date + 'T00:00:00').toISOString(),
      currency,
      detail: detail.trim() || undefined,
      categoryId,
      tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
    }

    try {
      if (installments) {
        const n = Math.max(1, Math.min(36, parseInt(numInstallments) || 1))
        const items: BulkCreateExpenseItem[] = Array.from({ length: n }, (_, i) => ({
          ...baseDto,
          description: `${description.trim()} ${i + 1}/${n}`,
          date: new Date(addMonths(date, i) + 'T00:00:00').toISOString(),
        }))
        await bulkCreate(items)
      } else {
        await createExpense(baseDto)
      }
      resetForm()
      onSuccess()
      onClose()
    } catch {
      // error shown via hook's error state
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>Nuevo Gasto</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Toggle cuotas */}
            <View style={styles.row}>
              <Text style={styles.label}>Cuotas</Text>
              <Switch
                value={installments}
                onValueChange={setInstallments}
                trackColor={{ false: '#374151', true: '#16a34a' }}
                thumbColor="#ffffff"
              />
            </View>
            {installments && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Número de cuotas (1–36)</Text>
                <TextInput
                  style={styles.input}
                  value={numInstallments}
                  onChangeText={setNumInstallments}
                  keyboardType="number-pad"
                  placeholderTextColor="#6b7280"
                  maxLength={2}
                />
              </View>
            )}

            {/* Moneda */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Moneda</Text>
              <View style={styles.currencyRow}>
                <TouchableOpacity
                  style={[styles.currencyBtn, currency === localCurrency && styles.currencyBtnActive]}
                  onPress={() => setCurrency(localCurrency)}
                >
                  <Text style={[styles.currencyBtnText, currency === localCurrency && styles.currencyBtnTextActive]}>
                    {localCurrency}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.currencyBtn, currency === 'USD' && styles.currencyBtnActive]}
                  onPress={() => setCurrency('USD')}
                >
                  <Text style={[styles.currencyBtnText, currency === 'USD' && styles.currencyBtnTextActive]}>
                    USD
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Monto */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Monto *</Text>
              <TextInput
                style={styles.input}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor="#6b7280"
              />
            </View>

            {/* Descripción */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Descripción *</Text>
              <TextInput
                style={styles.input}
                value={description}
                onChangeText={t => setDescription(t.slice(0, 500))}
                placeholder="Descripción del gasto"
                placeholderTextColor="#6b7280"
              />
            </View>

            {/* Detalle */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Detalle (opcional)</Text>
              <TextInput
                style={styles.input}
                value={detail}
                onChangeText={t => setDetail(t.slice(0, 200))}
                placeholder="Detalle adicional"
                placeholderTextColor="#6b7280"
              />
            </View>

            {/* Fecha */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Fecha</Text>
              <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
                <Text style={{ color: '#fff' }}>{date}</Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={new Date(date + 'T00:00:00')}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onDateChange}
                />
              )}
              {showDatePicker && Platform.OS === 'ios' && (
                <TouchableOpacity onPress={() => setShowDatePicker(false)} style={styles.dateConfirmBtn}>
                  <Text style={styles.dateConfirmText}>Listo</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Categoría */}
            {categories.length > 0 && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Categoría</Text>
                <View style={styles.chipsWrap}>
                  {categories.map(c => {
                    const active = categoryId === c.id
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[
                          styles.chip,
                          active && { backgroundColor: c.color + '33', borderColor: c.color },
                        ]}
                        onPress={() => setCategoryId(active ? undefined : c.id)}
                      >
                        <CategoryIcon icon={c.icon} color={c.color} size={18} />
                        <Text style={[styles.chipText, active && { color: c.color }]}>{c.name}</Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </View>
            )}

            {/* Tags */}
            {tags.length > 0 && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Tags</Text>
                <View style={styles.chipsWrap}>
                  {tags.map(t => {
                    const active = selectedTagIds.includes(t.id)
                    return (
                      <TouchableOpacity
                        key={t.id}
                        style={[
                          styles.chip,
                          active && { backgroundColor: t.color + '33', borderColor: t.color },
                        ]}
                        onPress={() => toggleTag(t.id)}
                      >
                        <View style={[styles.chipDot, { backgroundColor: t.color }]} />
                        <Text style={[styles.chipText, active && { color: t.color }]}>{t.name}</Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </View>
            )}

            {/* Error */}
            {error && <Text style={styles.errorText}>{error}</Text>}

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              {isLoading
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={styles.submitBtnText}>Registrar Gasto</Text>
              }
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#111827' },
  flex: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  closeBtn: { padding: 4 },
  closeBtnText: { color: '#9ca3af', fontSize: 18 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  label: { color: '#d1d5db', fontSize: 15, fontWeight: '500' },
  fieldGroup: { marginBottom: 16 },
  fieldLabel: { color: '#9ca3af', fontSize: 13, marginBottom: 6 },
  input: {
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#f9fafb',
    fontSize: 15,
  },
  currencyRow: { flexDirection: 'row', gap: 8 },
  currencyBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
  },
  currencyBtnActive: { backgroundColor: '#16a34a22', borderColor: '#16a34a' },
  currencyBtnText: { color: '#9ca3af', fontSize: 14, fontWeight: '600' },
  currencyBtnTextActive: { color: '#4ade80' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
  },
  chipDot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { color: '#9ca3af', fontSize: 13, fontWeight: '500' },
  errorText: { color: '#f87171', fontSize: 13, marginBottom: 12 },
  submitBtn: {
    backgroundColor: '#16a34a',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnDisabled: { backgroundColor: '#374151' },
  submitBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  dateConfirmBtn: {
    alignSelf: 'flex-end',
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#16a34a',
    borderRadius: 6,
  },
  dateConfirmText: {
    color: '#fff',
    fontWeight: '600',
  },
})
