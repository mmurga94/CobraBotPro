import { Ionicons } from '@expo/vector-icons'
import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmailSyncHint } from '@/features/emailForwarding/components/EmailSyncHint'
import { useCreateExpense } from '../hooks/useCreateExpense'
import { useUpdateExpense } from '../hooks/useUpdateExpense'
import { useExpenseCategories } from '../hooks/useExpenseCategories'
import { useExpenseSuperCategories } from '../hooks/useExpenseSuperCategories'
import { useCreateCategory } from '../hooks/useCreateCategory'
import { usePaymentMethods } from '../hooks/usePaymentMethods'
import { ExpenseTemplate } from '../api/expenseTemplatesApi'
import { BulkCreateExpenseItem, CreateExpenseDto, Expense, UpdateExpenseDto } from '../types'
import { ALL_IONICONS } from '../utils/allIonicons'
import { toLocalIsoDate } from '../utils/periodRange'
import { CategoryModal } from './CategoryModal'
import { ConfirmDialog } from './ConfirmDialog'
import { ExpenseCardFields, ExpenseCardValue, cardStyles } from './ExpenseCardFields'
import { ExpenseTemplatesBar } from './ExpenseTemplatesBar'

interface Props {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
  localCurrency: string
  /** Si se pasa, el modal funciona en modo edición sobre este gasto. */
  expense?: Expense
  /** Alta: muestra un acceso a importar desde foto (el alta manual es lo primero que se abre). */
  onImportFromPhoto?: () => void
  /** Alta: muestra la sugerencia de sincronizar el correo (si no lo sincronizó) y abre esa pantalla. */
  onOpenEmailSync?: () => void
  /** Alta: plantilla elegida en la pantalla del "+", que se aplica al abrir. */
  initialTemplate?: ExpenseTemplate | null
}

function todayIso(): string {
  return toLocalIsoDate(new Date())
}

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setMonth(d.getMonth() + months)
  return toLocalIsoDate(d)
}

function makeEmptyValue(localCurrency: string): ExpenseCardValue {
  return { description: '', amount: '', currency: localCurrency, date: todayIso(), categoryId: '', detail: '', paymentMethodId: '' }
}

function makeValueFromExpense(e: Expense): ExpenseCardValue {
  return {
    description: e.description,
    amount: String(e.amount),
    currency: e.currency,
    date: e.date.slice(0, 10),
    categoryId: e.categoryId ? String(e.categoryId) : '',
    detail: e.detail ?? '',
    paymentMethodId: e.paymentMethodId ? String(e.paymentMethodId) : '',
  }
}

export function ExpenseFormModal({ visible, onClose, onSuccess, localCurrency, expense, onImportFromPhoto, onOpenEmailSync, initialTemplate }: Props) {
  const isEdit = !!expense
  const { categories } = useExpenseCategories()
  const paymentMethods = usePaymentMethods()
  const { superCategories } = useExpenseSuperCategories()
  const { createCategory, isLoading: isCreatingCat } = useCreateCategory()
  const create = useCreateExpense()
  const update = useUpdateExpense()

  const isLoading = isEdit ? update.isLoading : create.isLoading
  const error = isEdit ? update.error : create.error

  const [installments, setInstallments] = useState(false)
  const [numInstallments, setNumInstallments] = useState('3')
  const [value, setValue] = useState<ExpenseCardValue>(() =>
    expense ? makeValueFromExpense(expense) : makeEmptyValue(localCurrency),
  )
  const [confirmNoCategoryVisible, setConfirmNoCategoryVisible] = useState(false)
  const [showCreateCat, setShowCreateCat] = useState(false)
  const amountInputRef = useRef<TextInput | null>(null)

  function fillFromTemplate(template: ExpenseTemplate) {
    // La categoría o el medio de pago pudieron haberse borrado: en ese caso quedan vacíos.
    const categoryExists = categories.some(c => c.id === template.categoryId)
    const paymentMethodExists = paymentMethods.some(p => p.id === template.paymentMethodId)
    setValue(prev => ({
      ...prev,
      description: template.description,
      categoryId: categoryExists ? String(template.categoryId) : '',
      paymentMethodId: paymentMethodExists ? String(template.paymentMethodId) : '',
    }))
  }

  function applyTemplate(template: ExpenseTemplate) {
    fillFromTemplate(template)
    // Solo falta el monto.
    amountInputRef.current?.focus()
  }

  useEffect(() => {
    if (!visible || !initialTemplate) return
    fillFromTemplate(initialTemplate)
    // Después de la animación de apertura: antes el input todavía no puede tomar el foco.
    const timer = setTimeout(() => amountInputRef.current?.focus(), 400)
    return () => clearTimeout(timer)
  }, [visible, initialTemplate])

  async function handleCreateCategory(
    name: string,
    _color: string | null,
    _icon: string | null,
    superCategoryId: number | null,
  ) {
    await createCategory({ name, superCategoryId, availableIcons: ALL_IONICONS }, newId => {
      setShowCreateCat(false)
      if (newId != null) setValue(prev => ({ ...prev, categoryId: String(newId) })) // auto-selecciona la categoría recién creada
    })
  }

  function resetForm() {
    setInstallments(false)
    setNumInstallments('3')
    setValue(makeEmptyValue(localCurrency))
  }

  function handleSubmit() {
    const parsedAmount = parseFloat(value.amount)
    if (!value.description.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return
    if (!value.categoryId) {
      setConfirmNoCategoryVisible(true)
      return
    }
    void persist()
  }

  async function persist() {
    setConfirmNoCategoryVisible(false)
    const parsedAmount = parseFloat(value.amount)
    if (!value.description.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return

    try {
      if (isEdit) {
        const dto: UpdateExpenseDto = {
          amount: parsedAmount,
          description: value.description.trim(),
          date: new Date(value.date + 'T00:00:00').toISOString(),
          currency: value.currency,
          detail: value.detail.trim() || undefined,
          categoryId: value.categoryId ? parseInt(value.categoryId) : undefined,
          paymentMethodId: value.paymentMethodId ? parseInt(value.paymentMethodId) : undefined,
        }
        await update.updateExpense(expense!.id, dto, () => {
          onSuccess()
          onClose()
        })
        return
      }

      const baseDto: CreateExpenseDto = {
        amount: parsedAmount,
        description: value.description.trim(),
        date: new Date(value.date + 'T00:00:00').toISOString(),
        currency: value.currency,
        detail: value.detail.trim() || undefined,
        categoryId: value.categoryId ? parseInt(value.categoryId) : undefined,
        paymentMethodId: value.paymentMethodId ? parseInt(value.paymentMethodId) : undefined,
      }

      if (installments) {
        const n = Math.max(1, Math.min(36, parseInt(numInstallments) || 1))
        const items: BulkCreateExpenseItem[] = Array.from({ length: n }, (_, i) => ({
          ...baseDto,
          description: `${value.description.trim()} ${i + 1}/${n}`,
          date: new Date(addMonths(value.date, i) + 'T00:00:00').toISOString(),
        }))
        await create.bulkCreate(items)
      } else {
        await create.createExpense(baseDto)
      }
      resetForm()
      onSuccess()
      onClose()
    } catch {
      // error mostrado vía el estado del hook
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{isEdit ? 'Editar Gasto' : 'Nuevo Gasto'}</Text>
            <View style={styles.headerActions}>
              {!isEdit && onImportFromPhoto && (
                <TouchableOpacity onPress={onImportFromPhoto} style={styles.photoBtn} activeOpacity={0.7}>
                  <Ionicons name="camera-outline" size={16} color="#a78bfa" />
                  <Text style={styles.photoBtnText}>Desde foto</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {!isEdit && (
              <ExpenseTemplatesBar
                description={value.description}
                categoryId={value.categoryId}
                paymentMethodId={value.paymentMethodId}
                categories={categories}
                onApply={applyTemplate}
              />
            )}

            <View style={cardStyles.cardCurrent}>
              <ExpenseCardFields
                value={value}
                onChange={(field, v) => setValue(prev => ({ ...prev, [field]: v }))}
                onToggleCategory={catId => setValue(prev => ({ ...prev, categoryId: catId }))}
                onCreateCategory={() => setShowCreateCat(true)}
                categories={categories}
                paymentMethods={paymentMethods}
                localCurrency={localCurrency}
                amountInputRef={amountInputRef}
                fill={false}
                belowAmount={
                  isEdit ? undefined : (
                    <View style={styles.installmentsBlock}>
                      <View style={styles.installmentsRow}>
                        <Text style={styles.installmentsLabel}>Cuotas</Text>
                        <Switch
                          value={installments}
                          onValueChange={setInstallments}
                          trackColor={{ false: '#374151', true: '#a78bfa' }}
                          thumbColor="#ffffff"
                        />
                      </View>
                      {installments && (
                        <View style={styles.installmentsInputRow}>
                          <Text style={styles.installmentsHint}>N° de cuotas (1–36)</Text>
                          <TextInput
                            style={styles.installmentsInput}
                            value={numInstallments}
                            onChangeText={setNumInstallments}
                            keyboardType="number-pad"
                            maxLength={2}
                            placeholderTextColor="#6b7280"
                          />
                        </View>
                      )}
                    </View>
                  )
                }
              />
            </View>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              {isLoading
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={styles.submitBtnText}>{isEdit ? 'Guardar Cambios' : 'Registrar Gasto'}</Text>
              }
            </TouchableOpacity>

            {!isEdit && onOpenEmailSync && <EmailSyncHint active={visible} onOpen={onOpenEmailSync} />}
          </ScrollView>
        </KeyboardAvoidingView>

        <ConfirmDialog
          visible={confirmNoCategoryVisible}
          onClose={() => setConfirmNoCategoryVisible(false)}
          icon="alert-circle"
          iconSize={32}
          title="Sin categoría"
          message="Este gasto no tiene categoría asignada. ¿Querés guardarlo igual?"
          confirmLabel="Guardar igual"
          onConfirm={() => void persist()}
        />

        <CategoryModal
          visible={showCreateCat}
          superCategories={superCategories}
          onClose={() => setShowCreateCat(false)}
          onSave={handleCreateCategory}
          isLoading={isCreatingCat}
          takenColors={new Set(categories.map(c => c.color.toLowerCase()))}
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
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  photoBtnText: { color: '#a78bfa', fontSize: 12, fontWeight: '600' },
  closeBtn: { padding: 4 },
  closeBtnText: { color: '#9ca3af', fontSize: 18 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40 },

  installmentsBlock: { marginTop: 10, marginBottom: 2 },
  installmentsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  installmentsLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  installmentsInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  installmentsHint: { color: '#606272', fontSize: 11, fontWeight: '500' },
  installmentsInput: {
    width: 64,
    color: '#ADAEB4',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
    borderRadius: 6,
  },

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
})
