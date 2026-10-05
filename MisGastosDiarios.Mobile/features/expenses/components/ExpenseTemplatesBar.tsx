import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { ExpenseCategory } from '../api/expenseCategoriesApi'
import { ExpenseTemplate } from '../api/expenseTemplatesApi'
import { useExpenseTemplates } from '../hooks/useExpenseTemplates'
import { usePaymentMethods } from '../hooks/usePaymentMethods'
import { CategoryIcon } from './CategoryIcon'
import { ConfirmDialog } from './ConfirmDialog'

type Props = {
  /** Descripción, categoría y medio de pago del gasto que se está cargando: se pueden guardar como plantilla. */
  description: string
  categoryId: string
  /** '' si ninguno. */
  paymentMethodId?: string
  categories: ExpenseCategory[]
  onApply: (template: ExpenseTemplate) => void
  /** false: solo para usar plantillas (p. ej. en la pantalla del "+"); se crean desde el alta manual. */
  allowSave?: boolean
}

/**
 * Gastos frecuentes pre-guardados (p. ej. taxis que no llegan por correo): tocar uno completa la
 * descripción, la categoría y el medio de pago, y solo falta el monto. Mantener presionado para borrarlo.
 */
export function ExpenseTemplatesBar({ description, categoryId, paymentMethodId = '', categories, onApply, allowSave = true }: Props) {
  const { templates, createTemplate, deleteTemplate } = useExpenseTemplates()
  const paymentMethods = usePaymentMethods()
  const [isSaving, setIsSaving] = useState(false)
  const [toDelete, setToDelete] = useState<ExpenseTemplate | null>(null)

  const trimmed = description.trim()
  // Mismo gasto si coinciden la descripción, la categoría y el medio de pago: "Taxi" en efectivo y
  // "Taxi" con Yape pueden ser dos plantillas.
  const isCurrent = (t: ExpenseTemplate) =>
    t.description.toLowerCase() === trimmed.toLowerCase()
    && String(t.categoryId ?? '') === categoryId
    && String(t.paymentMethodId ?? '') === paymentMethodId
  const alreadySaved = templates.some(isCurrent)
  const canSave = trimmed.length > 0 && !alreadySaved && !isSaving

  async function handleSave() {
    setIsSaving(true)
    try {
      await createTemplate({
        description: trimmed,
        categoryId: categoryId ? parseInt(categoryId) : undefined,
        paymentMethodId: paymentMethodId ? parseInt(paymentMethodId) : undefined,
      })
    } catch {
      // Sin feedback extra: el chip sigue disponible para reintentar.
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (!toDelete) return
    const id = toDelete.id
    setToDelete(null)
    await deleteTemplate(id).catch(() => {})
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Plantillas</Text>
      {templates.length === 0 && (
        <Text style={styles.hint}>
          {allowSave
            ? 'Guarda un gasto frecuente (ej. Taxi) para registrarlo después solo con el monto.'
            : 'En "Agregar manualmente" puedes guardar gastos frecuentes (ej. Taxi) para registrarlos solo con el monto.'}
        </Text>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        keyboardShouldPersistTaps="handled"
      >
        {templates.map(t => {
          const category = categories.find(c => c.id === t.categoryId)
          const paymentMethod = paymentMethods.find(m => m.id === t.paymentMethodId)
          const active = isCurrent(t)
          const color = category?.color ?? '#9ca3af'
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.chip, active && { borderColor: color, backgroundColor: color + '22' }]}
              onPress={() => onApply(t)}
              onLongPress={() => setToDelete(t)}
              activeOpacity={0.7}
            >
              {category && <CategoryIcon icon={category.icon} color={category.color} size={16} />}
              <Text style={[styles.chipText, active && { color }]} numberOfLines={1}>
                {t.description}
                {paymentMethod ? <Text style={styles.chipPaymentMethod}> · {paymentMethod.name}</Text> : null}
              </Text>
            </TouchableOpacity>
          )
        })}

        {allowSave && (
          <TouchableOpacity
            style={[styles.chip, styles.saveChip, !canSave && styles.saveChipDisabled]}
            onPress={handleSave}
            disabled={!canSave}
            activeOpacity={0.7}
          >
            {isSaving
              ? <ActivityIndicator size="small" color="#a78bfa" />
              : <Ionicons name="bookmark-outline" size={14} color="#a78bfa" />}
            <Text style={styles.saveChipText}>Guardar como plantilla</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <ConfirmDialog
        visible={toDelete !== null}
        onClose={() => setToDelete(null)}
        icon="trash-outline"
        variant="danger"
        title="Eliminar plantilla"
        message={toDelete ? `¿Eliminar la plantilla "${toDelete.description}"?` : undefined}
        confirmLabel="Eliminar"
        onConfirm={() => void handleDelete()}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { marginBottom: 12 },
  label: { color: '#606272', fontSize: 11, fontWeight: '500', marginBottom: 6 },
  hint: { color: '#6b7280', fontSize: 12, marginBottom: 8 },
  row: { gap: 8, paddingRight: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 180,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
  },
  chipText: { color: '#d1d5db', fontSize: 13, fontWeight: '600', flexShrink: 1 },
  chipPaymentMethod: { color: '#9ca3af', fontSize: 12, fontWeight: '500' },
  saveChip: { borderStyle: 'dashed', borderColor: '#a78bfa66', backgroundColor: 'transparent' },
  saveChipDisabled: { opacity: 0.4 },
  saveChipText: { color: '#a78bfa', fontSize: 12, fontWeight: '600' },
})
