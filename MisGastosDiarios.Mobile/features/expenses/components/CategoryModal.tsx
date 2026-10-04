import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { ExpenseCategory } from '../api/expenseCategoriesApi'
import { ExpenseSuperCategory } from '../api/expenseSuperCategoriesApi'
import { CategoryIcon } from './CategoryIcon'
import { IconPicker } from './IconPicker'
import { DEFAULT_CATEGORY_ICON } from '../constants/categoryIcons'

export const PALETTE = [
  '#f43f5e', '#fb923c', '#facc15', '#4ade80',
  '#2dd4bf', '#38bdf8', '#60a5fa', '#818cf8',
  '#c084fc', '#e879f9', '#f472b6', '#fb7185',
  '#34d399', '#a3e635',
]

export interface CategoryModalProps {
  visible: boolean
  initial?: ExpenseCategory
  superCategories: ExpenseSuperCategory[]
  onClose: () => void
  onSave: (name: string, color: string | null, icon: string | null, superCategoryId: number | null) => Promise<void>
  onAutoAssign?: (name: string, superCategoryId: number | null) => Promise<void>
  isLoading: boolean
  takenColors: Set<string>
}

export function CategoryModal({ visible, initial, superCategories, onClose, onSave, onAutoAssign, isLoading, takenColors }: CategoryModalProps) {
  const isEdit = !!initial
  const [name, setName] = useState(initial?.name ?? '')
  const [color, setColor] = useState(initial?.color ?? PALETTE[0])
  const [icon, setIcon] = useState<string>(initial?.icon ?? DEFAULT_CATEGORY_ICON)
  const [superCategoryId, setSuperCategoryId] = useState<number | null>(initial?.superCategoryId ?? null)
  const [showIconPicker, setShowIconPicker] = useState(false)
  const [isAutoAssigning, setIsAutoAssigning] = useState(false)

  function handleOpen() {
    setName(initial?.name ?? '')
    setColor(initial?.color ?? PALETTE[0])
    setIcon(initial?.icon ?? DEFAULT_CATEGORY_ICON)
    setSuperCategoryId(initial?.superCategoryId ?? null)
    setIsAutoAssigning(false)
  }

  async function handleAutoAssign() {
    if (!name.trim() || !onAutoAssign) return
    setIsAutoAssigning(true)
    try {
      await onAutoAssign(name.trim(), superCategoryId)
    } finally {
      setIsAutoAssigning(false)
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
      onShow={handleOpen}
    >
      <LinearGradient
        colors={['#000614', '#071734']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.flex}
      >
      <SafeAreaView style={styles.modalSafe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView style={styles.flex} contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isEdit ? 'Editar categoría' : 'Nueva categoría'}
              </Text>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {isEdit && (
              <View style={styles.iconPreviewRow}>
                <CategoryIcon icon={icon} color={color} size={64} />
                <TouchableOpacity style={styles.iconChangeBtn} onPress={() => setShowIconPicker(true)}>
                  <Text style={styles.iconChangeText}>Cambiar icono</Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={styles.fieldLabel}>Nombre</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Nombre de la categoría"
              placeholderTextColor="#6b7280"
              autoFocus
            />

            {isEdit && onAutoAssign && (
              <TouchableOpacity
                style={[styles.aiAssignBtn, (!name.trim() || isAutoAssigning || isLoading) && styles.aiAssignBtnDisabled]}
                onPress={handleAutoAssign}
                disabled={!name.trim() || isAutoAssigning || isLoading}
              >
                {isAutoAssigning
                  ? <ActivityIndicator color="#a78bfa" />
                  : <Text style={styles.aiAssignText}>✨ Asignar icono y color automáticamente</Text>
                }
              </TouchableOpacity>
            )}

            {isEdit && (
              <>
                <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Color</Text>
                <View style={styles.paletteGrid}>
                  {PALETTE.map(c => {
                    const taken = takenColors.has(c.toLowerCase())
                    return (
                      <TouchableOpacity
                        key={c}
                        disabled={taken}
                        style={[
                          styles.paletteCell,
                          { backgroundColor: c },
                          color === c && styles.paletteCellSelected,
                          taken && styles.paletteCellDisabled,
                        ]}
                        onPress={() => setColor(c)}
                      />
                    )
                  })}
                </View>
              </>
            )}

            {superCategories.length > 0 && (
              <>
                <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Grupo (opcional)</Text>
                <View style={styles.groupList}>
                  <TouchableOpacity
                    style={[styles.groupBtn, superCategoryId === null && styles.groupBtnSelected]}
                    onPress={() => setSuperCategoryId(null)}
                  >
                    <Text style={[styles.groupBtnText, superCategoryId === null && styles.groupBtnTextSelected]}>
                      Sin grupo
                    </Text>
                  </TouchableOpacity>
                  {superCategories.map(sc => (
                    <TouchableOpacity
                      key={sc.id}
                      style={[styles.groupBtn, superCategoryId === sc.id && styles.groupBtnSelected]}
                      onPress={() => setSuperCategoryId(sc.id)}
                    >
                      <CategoryIcon icon={sc.icon} color={sc.color} size={20} />
                      <Text style={[styles.groupBtnText, superCategoryId === sc.id && styles.groupBtnTextSelected]}>
                        {sc.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {!isEdit && (
              <View style={styles.aiHintBox}>
                <Text style={styles.aiHintText}>
                  ✨ Elegiremos un icono y color para vos automáticamente
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.saveBtn, (!name.trim() || isLoading || isAutoAssigning) && styles.saveBtnDisabled]}
              onPress={() => onSave(name.trim(), isEdit ? color : null, isEdit ? icon : null, superCategoryId)}
              disabled={!name.trim() || isLoading || isAutoAssigning}
            >
              {isLoading
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={styles.saveBtnText}>Guardar</Text>
              }
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>

        <IconPicker
          visible={showIconPicker}
          currentIcon={icon}
          currentColor={color}
          onSelect={(name) => setIcon(name)}
          onClose={() => setShowIconPicker(false)}
        />
      </SafeAreaView>
      </LinearGradient>
    </Modal>
  )
}

const styles = StyleSheet.create({
  modalSafe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  modalContent: { padding: 20, paddingBottom: 40 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  closeBtn: { padding: 4 },
  closeBtnText: { color: '#9ca3af', fontSize: 18 },
  fieldLabel: { color: '#9ca3af', fontSize: 13, marginBottom: 8 },
  iconPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 24,
  },
  iconChangeBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  iconChangeText: { color: '#9ca3af', fontSize: 14, fontWeight: '500' },
  aiHintBox: {
    backgroundColor: 'rgba(167,139,250,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.30)',
    borderRadius: 10,
    padding: 14,
    marginTop: 16,
    marginBottom: 8,
  },
  aiHintText: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 18,
  },
  aiAssignBtn: {
    marginTop: 16,
    backgroundColor: '#1e1b4b',
    borderWidth: 1,
    borderColor: '#6366f1',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  aiAssignBtnDisabled: {
    opacity: 0.5,
  },
  aiAssignText: {
    color: '#a78bfa',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#f9fafb',
    fontSize: 15,
  },
  paletteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  paletteCell: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  paletteCellSelected: {
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  paletteCellDisabled: { opacity: 0.25 },
  groupList: { gap: 8, marginBottom: 24 },
  groupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  groupBtnSelected: { borderColor: '#60a5fa', backgroundColor: 'rgba(96,165,250,0.15)' },
  groupBtnText: { color: '#9ca3af', fontSize: 14 },
  groupBtnTextSelected: { color: '#60a5fa', fontWeight: '600' },
  saveBtn: {
    backgroundColor: '#16a34a',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  saveBtnDisabled: { backgroundColor: '#374151' },
  saveBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  cancelBtn: {
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelBtnText: { color: '#9ca3af', fontSize: 15 },
})
