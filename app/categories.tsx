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
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import { useRouter } from 'expo-router'
import { useExpenseCategories } from '@/features/expenses/hooks/useExpenseCategories'
import { useCreateCategory } from '@/features/expenses/hooks/useCreateCategory'
import { useUpdateCategory } from '@/features/expenses/hooks/useUpdateCategory'
import { useDeleteCategory } from '@/features/expenses/hooks/useDeleteCategory'
import { useExpenseSuperCategories } from '@/features/expenses/hooks/useExpenseSuperCategories'
import { useCreateSuperCategory } from '@/features/expenses/hooks/useCreateSuperCategory'
import { useUpdateSuperCategory } from '@/features/expenses/hooks/useUpdateSuperCategory'
import { useDeleteSuperCategory } from '@/features/expenses/hooks/useDeleteSuperCategory'
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'
import { ExpenseSuperCategory } from '@/features/expenses/api/expenseSuperCategoriesApi'

const PALETTE = [
  '#f43f5e', '#fb923c', '#facc15', '#4ade80',
  '#2dd4bf', '#38bdf8', '#60a5fa', '#818cf8',
  '#c084fc', '#e879f9', '#f472b6', '#fb7185',
  '#34d399', '#a3e635',
]

// ─── Super Category Modal ────────────────────────────────────────────────────

interface SuperCategoryModalProps {
  visible: boolean
  initial?: ExpenseSuperCategory
  onClose: () => void
  onSave: (name: string, color: string) => Promise<void>
  isLoading: boolean
  takenColors: Set<string>
}

function SuperCategoryModal({ visible, initial, onClose, onSave, isLoading, takenColors }: SuperCategoryModalProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [color, setColor] = useState(initial?.color ?? PALETTE[0])

  function handleOpen() {
    setName(initial?.name ?? '')
    setColor(initial?.color ?? PALETTE[0])
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
      onShow={handleOpen}
    >
      <SafeAreaView style={styles.modalSafe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView style={styles.flex} contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {initial ? 'Editar super categoría' : 'Nueva super categoría'}
              </Text>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Nombre</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Nombre del grupo"
              placeholderTextColor="#6b7280"
              autoFocus
            />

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

            <TouchableOpacity
              style={[styles.saveBtn, (!name.trim() || isLoading) && styles.saveBtnDisabled]}
              onPress={() => onSave(name.trim(), color)}
              disabled={!name.trim() || isLoading}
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
      </SafeAreaView>
    </Modal>
  )
}

// ─── Category Modal ──────────────────────────────────────────────────────────

interface CategoryModalProps {
  visible: boolean
  initial?: ExpenseCategory
  superCategories: ExpenseSuperCategory[]
  onClose: () => void
  onSave: (name: string, color: string, superCategoryId: number | null) => Promise<void>
  isLoading: boolean
  takenColors: Set<string>
}

function CategoryModal({ visible, initial, superCategories, onClose, onSave, isLoading, takenColors }: CategoryModalProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [color, setColor] = useState(initial?.color ?? PALETTE[0])
  const [superCategoryId, setSuperCategoryId] = useState<number | null>(initial?.superCategoryId ?? null)

  function handleOpen() {
    setName(initial?.name ?? '')
    setColor(initial?.color ?? PALETTE[0])
    setSuperCategoryId(initial?.superCategoryId ?? null)
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
      onShow={handleOpen}
    >
      <SafeAreaView style={styles.modalSafe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView style={styles.flex} contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {initial ? 'Editar categoría' : 'Nueva categoría'}
              </Text>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Nombre</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Nombre de la categoría"
              placeholderTextColor="#6b7280"
              autoFocus
            />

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
                      <View style={[styles.groupDot, { backgroundColor: sc.color }]} />
                      <Text style={[styles.groupBtnText, superCategoryId === sc.id && styles.groupBtnTextSelected]}>
                        {sc.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            <TouchableOpacity
              style={[styles.saveBtn, (!name.trim() || isLoading) && styles.saveBtnDisabled]}
              onPress={() => onSave(name.trim(), color, superCategoryId)}
              disabled={!name.trim() || isLoading}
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
      </SafeAreaView>
    </Modal>
  )
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function CategoriesScreen() {
  const router = useRouter()
  const { categories, refetch: refetchCategories } = useExpenseCategories()
  const { superCategories, refetch: refetchSuperCategories } = useExpenseSuperCategories()
  const { createCategory, isLoading: isCreatingCat } = useCreateCategory()
  const { updateCategory, isLoading: isUpdatingCat } = useUpdateCategory()
  const { deleteCategory } = useDeleteCategory()
  const { createSuperCategory, isLoading: isCreatingSuperCat } = useCreateSuperCategory()
  const { updateSuperCategory, isLoading: isUpdatingSuperCat } = useUpdateSuperCategory()
  const { deleteSuperCategory } = useDeleteSuperCategory()

  const [showCreateCat, setShowCreateCat] = useState(false)
  const [editCat, setEditCat] = useState<ExpenseCategory | null>(null)
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<number | null>(null)

  const [showCreateSuperCat, setShowCreateSuperCat] = useState(false)
  const [editSuperCat, setEditSuperCat] = useState<ExpenseSuperCategory | null>(null)
  const [confirmDeleteSuperCatId, setConfirmDeleteSuperCatId] = useState<number | null>(null)

  const insets = useSafeAreaInsets()

  // Category handlers
  async function handleCreateCategory(name: string, color: string, superCategoryId: number | null) {
    await createCategory({ name, color }, () => {
      setShowCreateCat(false)
      refetchCategories()
    })
  }

  async function handleUpdateCategory(name: string, color: string, superCategoryId: number | null) {
    if (!editCat) return
    await updateCategory({ id: editCat.id, name, color, superCategoryId }, () => {
      setEditCat(null)
      refetchCategories()
    })
  }

  function handleDeleteCategory(id: number) {
    deleteCategory(id, () => {
      setConfirmDeleteCatId(null)
      refetchCategories()
    })
  }

  // Super category handlers
  async function handleCreateSuperCategory(name: string, color: string) {
    await createSuperCategory({ name, color }, () => {
      setShowCreateSuperCat(false)
      refetchSuperCategories()
    })
  }

  async function handleUpdateSuperCategory(name: string, color: string) {
    if (!editSuperCat) return
    await updateSuperCategory({ id: editSuperCat.id, name, color }, () => {
      setEditSuperCat(null)
      refetchSuperCategories()
    })
  }

  function handleDeleteSuperCategory(id: number) {
    deleteSuperCategory(id, () => {
      setConfirmDeleteSuperCatId(null)
      refetchSuperCategories()
      refetchCategories()
    })
  }

  function renderCategoryItem(item: ExpenseCategory) {
    return (
      <View key={item.id} style={styles.categoryItem}>
        <View style={[styles.colorDot, { backgroundColor: item.color }]} />
        <Text style={styles.categoryName} numberOfLines={1}>{item.name}</Text>

        {confirmDeleteCatId === item.id ? (
          <View style={styles.confirmRow}>
            <Text style={styles.confirmText}>¿Eliminar?</Text>
            <TouchableOpacity style={styles.confirmYes} onPress={() => handleDeleteCategory(item.id)}>
              <Text style={styles.confirmYesText}>Sí</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmNo} onPress={() => setConfirmDeleteCatId(null)}>
              <Text style={styles.confirmNoText}>No</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setEditCat(item)}>
              <FontAwesome name="pencil" size={16} color="#60a5fa" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setConfirmDeleteCatId(item.id)}>
              <FontAwesome name="trash" size={16} color="#f87171" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    )
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <FontAwesome name="arrow-left" size={18} color="#9ca3af" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Categorías</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Super categories section */}
        <View style={styles.sectionHeader}>
          <FontAwesome name="th-large" size={16} color="#818cf8" style={{ marginRight: 8 }} />
          <Text style={styles.sectionTitle}>Super categorías</Text>
          <TouchableOpacity onPress={() => setShowCreateSuperCat(true)} style={[styles.sectionAddBtn, { backgroundColor: '#4f46e5' }]}>
            <FontAwesome name="plus" size={14} color="#ffffff" />
            <Text style={styles.sectionAddBtnText}>Agregar</Text>
          </TouchableOpacity>
        </View>

        {superCategories.length === 0 ? (
          <View style={styles.sectionEmpty}>
            <Text style={styles.emptyText}>Sin super categorías</Text>
          </View>
        ) : (
          superCategories.map(item => {
            const catCount = categories.filter(c => c.superCategoryId === item.id).length
            return (
              <View key={item.id} style={styles.categoryItem}>
                <View style={[styles.colorDot, { backgroundColor: item.color }]} />
                <Text style={styles.categoryName} numberOfLines={1}>
                  {item.name}
                  <Text style={styles.countBadge}> ({catCount})</Text>
                </Text>

                {confirmDeleteSuperCatId === item.id ? (
                  <View style={styles.confirmRow}>
                    <Text style={styles.confirmText}>¿Eliminar?</Text>
                    <TouchableOpacity style={styles.confirmYes} onPress={() => handleDeleteSuperCategory(item.id)}>
                      <Text style={styles.confirmYesText}>Sí</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.confirmNo} onPress={() => setConfirmDeleteSuperCatId(null)}>
                      <Text style={styles.confirmNoText}>No</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.actions}>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => setEditSuperCat(item)}>
                      <FontAwesome name="pencil" size={16} color="#60a5fa" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => setConfirmDeleteSuperCatId(item.id)}>
                      <FontAwesome name="trash" size={16} color="#f87171" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )
          })
        )}

        {/* Categories section */}
        <View style={[styles.sectionHeader, { marginTop: 24 }]}>
          <FontAwesome name="tag" size={16} color="#facc15" style={{ marginRight: 8 }} />
          <Text style={styles.sectionTitle}>Categorías</Text>
          <TouchableOpacity onPress={() => setShowCreateCat(true)} style={[styles.sectionAddBtn, { backgroundColor: '#ca8a04' }]}>
            <FontAwesome name="plus" size={14} color="#ffffff" />
            <Text style={styles.sectionAddBtnText}>Agregar</Text>
          </TouchableOpacity>
        </View>

        {categories.length === 0 ? (
          <View style={styles.sectionEmpty}>
            <Text style={styles.emptyText}>Sin categorías</Text>
          </View>
        ) : (
          <>
            {(() => {
              const superCatIds = new Set(superCategories.map(s => s.id))
              const orphans = categories.filter(c => !c.superCategoryId || !superCatIds.has(c.superCategoryId))
              if (orphans.length === 0) return null
              return (
                <View>
                  <View style={styles.subGroupHeader}>
                    <Text style={styles.subGroupTitle}>Sin super categoría</Text>
                  </View>
                  {orphans.map(item => renderCategoryItem(item))}
                </View>
              )
            })()}
            {superCategories.map(sc => {
              const children = categories.filter(c => c.superCategoryId === sc.id)
              if (children.length === 0) return null
              return (
                <View key={`sc-${sc.id}`}>
                  <View style={styles.subGroupHeader}>
                    <View style={[styles.colorDot, { backgroundColor: sc.color }]} />
                    <Text style={styles.subGroupTitle}>{sc.name}</Text>
                  </View>
                  {children.map(item => renderCategoryItem(item))}
                </View>
              )
            })}
          </>
        )}
      </ScrollView>

      {/* Super category modals */}
      <SuperCategoryModal
        visible={showCreateSuperCat}
        onClose={() => setShowCreateSuperCat(false)}
        onSave={handleCreateSuperCategory}
        isLoading={isCreatingSuperCat}
        takenColors={new Set(superCategories.map(s => s.color.toLowerCase()))}
      />
      <SuperCategoryModal
        visible={editSuperCat !== null}
        initial={editSuperCat ?? undefined}
        onClose={() => setEditSuperCat(null)}
        onSave={handleUpdateSuperCategory}
        isLoading={isUpdatingSuperCat}
        takenColors={new Set(superCategories.filter(s => s.id !== editSuperCat?.id).map(s => s.color.toLowerCase()))}
      />

      {/* Category modals */}
      <CategoryModal
        visible={showCreateCat}
        superCategories={superCategories}
        onClose={() => setShowCreateCat(false)}
        onSave={handleCreateCategory}
        isLoading={isCreatingCat}
        takenColors={new Set(categories.map(c => c.color.toLowerCase()))}
      />
      <CategoryModal
        visible={editCat !== null}
        initial={editCat ?? undefined}
        superCategories={superCategories}
        onClose={() => setEditCat(null)}
        onSave={handleUpdateCategory}
        isLoading={isUpdatingCat}
        takenColors={new Set(categories.filter(c => c.id !== editCat?.id).map(c => c.color.toLowerCase()))}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
  },
  backBtn: { padding: 4, marginRight: 12 },
  headerTitle: { flex: 1, color: '#ffffff', fontSize: 18, fontWeight: '700' },
  scrollContent: { padding: 12, paddingBottom: 40 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { flex: 1, color: '#ffffff', fontSize: 16, fontWeight: '700' },
  sectionAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#16a34a',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  sectionAddBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  sectionEmpty: { paddingVertical: 16, alignItems: 'center' },
  emptyText: { color: '#4b5563', fontSize: 14 },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1f2937',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  colorDot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
  categoryName: { flex: 1, color: '#e5e7eb', fontSize: 15 },
  countBadge: { color: '#6b7280', fontSize: 13 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginRight: 8,
    gap: 4,
    maxWidth: 100,
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: { padding: 6 },
  confirmRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  confirmText: { color: '#d1d5db', fontSize: 13 },
  confirmYes: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  confirmYesText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  confirmNo: {
    backgroundColor: '#374151',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  confirmNoText: { color: '#d1d5db', fontSize: 13 },
  subGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
    gap: 6,
  },
  subGroupTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  // Modal styles
  modalSafe: { flex: 1, backgroundColor: '#111827' },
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
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  groupBtnSelected: { borderColor: '#60a5fa', backgroundColor: '#1e3a5f' },
  groupDot: { width: 10, height: 10, borderRadius: 5 },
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
