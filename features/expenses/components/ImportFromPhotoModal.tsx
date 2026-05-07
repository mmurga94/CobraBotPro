import { useState } from 'react'
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import { useExpenseCategories } from '../hooks/useExpenseCategories'
import { useExpenseTags } from '../hooks/useExpenseTags'
import { useCreateCategory } from '../hooks/useCreateCategory'
import { expensesApi } from '../api/expensesApi'
import { EditableExpenseRow } from '../types'
import { CategoryIcon } from './CategoryIcon'
import { ALL_IONICONS } from '../utils/allIonicons'

interface Props {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
  localCurrency: string
}

function todayIso(): string {
  return new Date().toISOString().split('T')[0]
}

function makeId(): string {
  return Math.random().toString(36).slice(2)
}

export function ImportFromPhotoModal({ visible, onClose, onSuccess, localCurrency }: Props) {
  const { categories, refetch: refetchCategories } = useExpenseCategories()
  const { createCategory, isLoading: isCreatingCategory } = useCreateCategory()
  const tags = useExpenseTags()
  const [step, setStep] = useState<'upload' | 'preview'>('upload')
  const [images, setImages] = useState<{ uri: string }[]>([])
  const [rows, setRows] = useState<EditableExpenseRow[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pickerRowId, setPickerRowId] = useState<string | null>(null)
  const [isCategoryMode, setIsCategoryMode] = useState(false)
  const [categorySelectedIds, setCategorySelectedIds] = useState<string[]>([])
  const [bulkCategoryId, setBulkCategoryId] = useState('')
  const [showNewCatForm, setShowNewCatForm] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatColor, setNewCatColor] = useState('#6366f1')

  const PRESET_COLORS = ['#6366f1','#ec4444','#f59e0b','#10b981','#3b82f6','#8b5cf6','#f43f5e','#06b6d4','#84cc16','#f97316']

  function handleClose() {
    setStep('upload')
    setImages([])
    setRows([])
    setError(null)
    setIsCategoryMode(false)
    setCategorySelectedIds([])
    setBulkCategoryId('')
    setShowNewCatForm(false)
    setNewCatName('')
    setNewCatColor('#6366f1')
    onClose()
  }

  async function handleCreateCategory() {
    if (!newCatName.trim()) return
    await createCategory({ name: newCatName.trim(), availableIcons: ALL_IONICONS }, async () => {
      await refetchCategories()
      setShowNewCatForm(false)
      setNewCatName('')
      setNewCatColor('#6366f1')
    })
  }

  async function pickFromGallery() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    })
    if (!result.canceled) {
      setImages(prev => [...prev, ...result.assets.map(a => ({ uri: a.uri }))])
    }
  }

  async function pickFromCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Se necesita acceso a la cámara.')
      return
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 })
    if (!result.canceled) {
      setImages(prev => [...prev, { uri: result.assets[0].uri }])
    }
  }

  function removeImage(idx: number) {
    setImages(prev => prev.filter((_, i) => i !== idx))
  }

  async function handleAnalyze() {
    if (images.length === 0) return
    setIsAnalyzing(true)
    setError(null)
    try {
      const allRows: EditableExpenseRow[] = []
      for (const img of images) {
        const formData = new FormData()
        formData.append('image', { uri: img.uri, name: 'photo.jpg', type: 'image/jpeg' } as any)
        const extracted = await expensesApi.extractFromImage(formData)
        for (const item of extracted) {
          allRows.push({
            id: makeId(),
            description: item.description,
            amount: String(item.amount),
            date: item.date ? item.date.slice(0, 10) : todayIso(),
            currency: item.currency ?? localCurrency,
            categoryId: item.autoCategoryId ? String(item.autoCategoryId) : '',
            selected: true,
            detail: '',
            tagIds: [],
            isDuplicate: item.isDuplicate ?? false,
            isAutoCategory: !!item.autoCategoryId,
          })
        }
      }
      setRows(allRows)
      setStep('preview')
    } catch {
      setError('Error al analizar las imágenes. Intenta de nuevo.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  function updateRow(id: string, field: keyof EditableExpenseRow, value: string | boolean) {
    setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r))
  }

  function updateRowTags(id: string, tagIds: number[]) {
    setRows(prev => prev.map(r => r.id === id ? { ...r, tagIds } : r))
  }

  function handleBulkApply() {
    if (!bulkCategoryId || categorySelectedIds.length === 0) return
    const updatedRows = rows.map(r =>
      categorySelectedIds.includes(r.id) ? { ...r, categoryId: bulkCategoryId } : r
    )
    setRows(updatedRows)
    setCategorySelectedIds([])
    setBulkCategoryId('')
    const stillUncategorized = updatedRows.some(r => !r.categoryId)
    if (!stillUncategorized) setIsCategoryMode(false)
  }

  function removeRow(id: string) {
    setRows(prev => prev.filter(r => r.id !== id))
  }

  async function handleSave() {
    const selected = rows.filter(r => r.selected)
    if (selected.length === 0) return
    setIsSaving(true)
    setError(null)
    try {
      const items = selected.map(r => ({
        description: r.description.trim(),
        amount: parseFloat(r.amount) || 0,
        date: new Date(r.date + 'T00:00:00').toISOString(),
        currency: r.currency,
        categoryId: r.categoryId ? parseInt(r.categoryId) : undefined,
        detail: r.detail.trim() || undefined,
        tagIds: r.tagIds.length > 0 ? r.tagIds : undefined,
      }))
      await expensesApi.bulkCreateExpenses(items)
      onSuccess()
      handleClose()
    } catch {
      setError('Error al guardar los gastos. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  const selectedCount = rows.filter(r => r.selected).length

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={isCategoryMode ? () => setIsCategoryMode(false) : handleClose}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          {/* Izquierda: ← Volver en preview/categoryMode, vacío en upload */}
          {step === 'preview' && !isCategoryMode ? (
            <TouchableOpacity onPress={() => setStep('upload')} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>← Volver</Text>
            </TouchableOpacity>
          ) : isCategoryMode ? (
            <TouchableOpacity onPress={() => setIsCategoryMode(false)} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>← Volver</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 60 }} />
          )}

          {/* Título */}
          <Text style={styles.title}>
            {step === 'upload' ? 'Importar desde foto' : isCategoryMode ? 'Categorizar' : 'Revisar gastos'}
          </Text>

          {/* Derecha: ✕ en upload, Categorizar/Cancelar en preview */}
          {step === 'preview' && !isCategoryMode ? (
            <TouchableOpacity onPress={() => { setIsCategoryMode(true); setCategorySelectedIds([]); setBulkCategoryId('') }}>
              <Text style={styles.categorizeBtnText}>Categorizar</Text>
            </TouchableOpacity>
          ) : isCategoryMode ? (
            <TouchableOpacity onPress={() => setIsCategoryMode(false)}>
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ─── STEP: UPLOAD ─── */}
        {step === 'upload' && (
          <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent}>
            {images.length === 0 ? (
              <TouchableOpacity style={styles.dropZone} onPress={pickFromGallery}>
                <Text style={styles.dropZoneIcon}>📷</Text>
                <Text style={styles.dropZoneText}>Toca para seleccionar fotos</Text>
                <Text style={styles.dropZoneHint}>o usa los botones de abajo</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.thumbnailGrid}>
                {images.map((img, idx) => (
                  <View key={idx} style={styles.thumbnailWrapper}>
                    <Image source={{ uri: img.uri }} style={styles.thumbnail} />
                    <TouchableOpacity style={styles.removeBadge} onPress={() => removeImage(idx)}>
                      <Text style={styles.removeBadgeText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity style={styles.addMoreBtn} onPress={pickFromGallery}>
                  <Text style={styles.addMoreText}>+</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Source buttons */}
            <View style={styles.sourceRow}>
              <TouchableOpacity style={styles.sourceBtn} onPress={pickFromCamera}>
                <Text style={styles.sourceBtnText}>📷 Cámara</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sourceBtn} onPress={pickFromGallery}>
                <Text style={styles.sourceBtnText}>🖼 Galería</Text>
              </TouchableOpacity>
            </View>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={[styles.analyzeBtn, (images.length === 0 || isAnalyzing) && styles.analyzeBtnDisabled]}
              onPress={handleAnalyze}
              disabled={images.length === 0 || isAnalyzing}
            >
              {isAnalyzing
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={styles.analyzeBtnText}>Analizar ({images.length} foto{images.length !== 1 ? 's' : ''})</Text>
              }
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* ─── STEP: PREVIEW ─── */}
        {step === 'preview' && (
          <>
            {rows.length === 0 ? (
              <View style={styles.emptyPreview}>
                <Text style={styles.emptyPreviewText}>No se encontraron gastos en las imágenes.</Text>
                <TouchableOpacity onPress={() => setStep('upload')} style={styles.sourceBtn}>
                  <Text style={styles.sourceBtnText}>Volver</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent}>
                  {rows.filter(row => !isCategoryMode || !row.categoryId).map(row => {
                    const cat = categories.find(c => String(c.id) === row.categoryId)
                    return (
                      <View
                        key={row.id}
                        style={[
                          styles.rowCard,
                          row.isDuplicate && (row.selected ? styles.rowCardDuplicate : styles.rowCardDuplicateDim),
                          !row.isDuplicate && row.isAutoCategory && (row.selected ? styles.rowCardAutoCategory : styles.rowCardAutoCategoryDim),
                        ]}
                      >
                        {/* Row header: checkbox + delete */}
                        {isCategoryMode ? (
                          <TouchableOpacity
                            style={styles.categoryModeRow}
                            onPress={() => {
                              const isSelected = categorySelectedIds.includes(row.id)
                              setCategorySelectedIds(prev =>
                                isSelected ? prev.filter(x => x !== row.id) : [...prev, row.id]
                              )
                            }}
                          >
                            <View style={[styles.checkbox, categorySelectedIds.includes(row.id) && styles.checkboxChecked]}>
                              {categorySelectedIds.includes(row.id) && <Text style={styles.checkboxTick}>✓</Text>}
                            </View>
                            <Text style={[styles.bulkRowDescription, { flex: 1 }]} numberOfLines={1} ellipsizeMode="tail">
                              {row.description}
                            </Text>
                            <Text style={styles.bulkRowDate} numberOfLines={1}>
                              {row.date}
                            </Text>
                            <Text style={styles.bulkRowAmount} numberOfLines={1}>
                              {row.amount} {row.currency}
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <View style={styles.rowCardHeader}>
                            <TouchableOpacity
                              style={styles.checkboxRow}
                              onPress={() => updateRow(row.id, 'selected', !row.selected)}
                            >
                              <View style={[styles.checkbox, row.selected && styles.checkboxChecked]}>
                                {row.selected && <Text style={styles.checkboxTick}>✓</Text>}
                              </View>
                              <Text style={styles.checkboxLabel}>Incluir</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => removeRow(row.id)}>
                              <Text style={styles.deleteRowBtn}>✕</Text>
                            </TouchableOpacity>
                          </View>
                        )}

                        {row.isDuplicate && (
                          <Text style={styles.duplicateWarning}>⚠️ Ya existe un gasto igual</Text>
                        )}
                        {row.isAutoCategory && (
                          <Text style={styles.autoCategoryWarning}>🤖 Categoría asignada automáticamente</Text>
                        )}

                        {!isCategoryMode && (
                          <>
                            {/* Description */}
                            <Text style={styles.fieldLabel}>Descripción</Text>
                            <TextInput
                              style={styles.input}
                              value={row.description}
                              onChangeText={v => updateRow(row.id, 'description', v)}
                              placeholderTextColor="#6b7280"
                              placeholder="Descripción"
                            />

                            {/* Amount + Currency */}
                            <View style={styles.amountRow}>
                              <View style={styles.amountField}>
                                <Text style={styles.fieldLabel}>Monto</Text>
                                <TextInput
                                  style={styles.input}
                                  value={row.amount}
                                  onChangeText={v => updateRow(row.id, 'amount', v)}
                                  keyboardType="decimal-pad"
                                  placeholderTextColor="#6b7280"
                                  placeholder="0.00"
                                />
                              </View>
                              <View style={styles.currencyField}>
                                <Text style={styles.fieldLabel}>Moneda</Text>
                                <View style={styles.currencyToggle}>
                                  <TouchableOpacity
                                    style={[styles.currencyBtn, row.currency === localCurrency && styles.currencyBtnActive]}
                                    onPress={() => updateRow(row.id, 'currency', localCurrency)}
                                  >
                                    <Text style={[styles.currencyBtnText, row.currency === localCurrency && styles.currencyBtnTextActive]}>
                                      {localCurrency}
                                    </Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    style={[styles.currencyBtn, row.currency === 'USD' && styles.currencyBtnActive]}
                                    onPress={() => updateRow(row.id, 'currency', 'USD')}
                                  >
                                    <Text style={[styles.currencyBtnText, row.currency === 'USD' && styles.currencyBtnTextActive]}>
                                      USD
                                    </Text>
                                  </TouchableOpacity>
                                </View>
                              </View>
                            </View>

                            {/* Date */}
                            <Text style={styles.fieldLabel}>Fecha</Text>
                            <TouchableOpacity style={styles.input} onPress={() => setPickerRowId(row.id)}>
                              <Text style={{ color: '#f9fafb' }}>{row.date}</Text>
                            </TouchableOpacity>
                            {pickerRowId === row.id && (
                              <DateTimePicker
                                value={new Date(row.date + 'T00:00:00')}
                                mode="date"
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                onChange={(_: DateTimePickerEvent, selected?: Date) => {
                                  if (Platform.OS === 'android') setPickerRowId(null)
                                  if (selected) updateRow(row.id, 'date', selected.toISOString().split('T')[0])
                                }}
                              />
                            )}
                            {pickerRowId === row.id && Platform.OS === 'ios' && (
                              <TouchableOpacity onPress={() => setPickerRowId(null)} style={styles.dateConfirmBtn}>
                                <Text style={styles.dateConfirmText}>Listo</Text>
                              </TouchableOpacity>
                            )}

                            {/* Detail */}
                            <Text style={styles.fieldLabel}>Detalle (opcional)</Text>
                            <TextInput
                              style={styles.input}
                              value={row.detail}
                              onChangeText={v => updateRow(row.id, 'detail', v)}
                              placeholderTextColor="#6b7280"
                              placeholder="Detalle adicional"
                            />

                            {/* Category chips */}
                            <Text style={styles.fieldLabel}>Categoría</Text>
                            <View style={styles.chipsWrap}>
                              {categories.map(c => {
                                const active = row.categoryId === String(c.id)
                                return (
                                  <TouchableOpacity
                                    key={c.id}
                                    style={[styles.chip, active && { backgroundColor: c.color + '33', borderColor: c.color }]}
                                    onPress={() => updateRow(row.id, 'categoryId', active ? '' : String(c.id))}
                                  >
                                    <CategoryIcon icon={c.icon} color={c.color} size={16} />
                                    <Text style={[styles.chipText, active && { color: c.color }]}>{c.name}</Text>
                                  </TouchableOpacity>
                                )
                              })}
                            </View>
                            <TouchableOpacity onPress={() => setShowNewCatForm(v => !v)} style={styles.addCatBtn}>
                              <Text style={styles.addCatBtnText}>+ Nueva categoría</Text>
                            </TouchableOpacity>
                            {showNewCatForm && (
                              <View style={styles.newCatForm}>
                                <TextInput
                                  style={styles.newCatInput}
                                  placeholder="Nombre de categoría"
                                  placeholderTextColor="#6b7280"
                                  value={newCatName}
                                  onChangeText={setNewCatName}
                                  autoFocus
                                />
                                <View style={styles.colorSwatches}>
                                  {PRESET_COLORS.map(color => (
                                    <TouchableOpacity
                                      key={color}
                                      style={[styles.swatch, { backgroundColor: color }, newCatColor === color && styles.swatchActive]}
                                      onPress={() => setNewCatColor(color)}
                                    />
                                  ))}
                                </View>
                                <View style={styles.newCatActions}>
                                  <TouchableOpacity onPress={() => { setShowNewCatForm(false); setNewCatName(''); setNewCatColor('#6366f1') }}>
                                    <Text style={styles.newCatCancel}>Cancelar</Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    style={[styles.newCatSaveBtn, (!newCatName.trim() || isCreatingCategory) && styles.saveBtnDisabled]}
                                    onPress={handleCreateCategory}
                                    disabled={!newCatName.trim() || isCreatingCategory}
                                  >
                                    {isCreatingCategory
                                      ? <ActivityIndicator color="#fff" size="small" />
                                      : <Text style={styles.newCatSaveBtnText}>Crear</Text>
                                    }
                                  </TouchableOpacity>
                                </View>
                              </View>
                            )}

                            {/* Tag chips */}
                            {tags.length > 0 && (
                              <>
                                <Text style={styles.fieldLabel}>Tags</Text>
                                <View style={styles.chipsWrap}>
                                  {tags.map(t => {
                                    const active = row.tagIds.includes(t.id)
                                    return (
                                      <TouchableOpacity
                                        key={t.id}
                                        style={[styles.chip, active && { backgroundColor: t.color + '33', borderColor: t.color }]}
                                        onPress={() => {
                                          const next = active
                                            ? row.tagIds.filter(x => x !== t.id)
                                            : [...row.tagIds, t.id]
                                          updateRowTags(row.id, next)
                                        }}
                                      >
                                        <View style={[styles.chipDot, { backgroundColor: t.color }]} />
                                        <Text style={[styles.chipText, active && { color: t.color }]}>{t.name}</Text>
                                      </TouchableOpacity>
                                    )
                                  })}
                                </View>
                              </>
                            )}
                          </>
                        )}
                      </View>
                    )
                  })}
                  {error && <Text style={styles.errorText}>{error}</Text>}
                </ScrollView>

                {/* Sticky footer */}
                {isCategoryMode ? (
                  <View style={styles.bulkFooter}>
                    <View style={styles.bulkFooterTop}>
                      <Text style={styles.checkboxLabel}>{categorySelectedIds.length} seleccionados</Text>
                      <TouchableOpacity onPress={() => { setIsCategoryMode(false); setCategorySelectedIds([]); setBulkCategoryId('') }}>
                        <Text style={styles.bulkCancelText}>Cancelar</Text>
                      </TouchableOpacity>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bulkFooterCategories}>
                      {categories.map(c => {
                        const active = bulkCategoryId === String(c.id)
                        return (
                          <TouchableOpacity
                            key={c.id}
                            style={[styles.chip, { marginRight: 6 }, active && { backgroundColor: c.color + '33', borderColor: c.color }]}
                            onPress={() => setBulkCategoryId(active ? '' : String(c.id))}
                          >
                            <CategoryIcon icon={c.icon} color={c.color} size={16} />
                            <Text style={[styles.chipText, active && { color: c.color }]}>{c.name}</Text>
                          </TouchableOpacity>
                        )
                      })}
                    </ScrollView>
                    <TouchableOpacity onPress={() => setShowNewCatForm(v => !v)} style={styles.addCatBtn}>
                      <Text style={styles.addCatBtnText}>+ Nueva categoría</Text>
                    </TouchableOpacity>
                    {showNewCatForm && (
                      <View style={styles.newCatForm}>
                        <TextInput
                          style={styles.newCatInput}
                          placeholder="Nombre de categoría"
                          placeholderTextColor="#6b7280"
                          value={newCatName}
                          onChangeText={setNewCatName}
                          autoFocus
                        />
                        <View style={styles.colorSwatches}>
                          {PRESET_COLORS.map(color => (
                            <TouchableOpacity
                              key={color}
                              style={[styles.swatch, { backgroundColor: color }, newCatColor === color && styles.swatchActive]}
                              onPress={() => setNewCatColor(color)}
                            />
                          ))}
                        </View>
                        <View style={styles.newCatActions}>
                          <TouchableOpacity onPress={() => { setShowNewCatForm(false); setNewCatName(''); setNewCatColor('#6366f1') }}>
                            <Text style={styles.newCatCancel}>Cancelar</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.newCatSaveBtn, (!newCatName.trim() || isCreatingCategory) && styles.saveBtnDisabled]}
                            onPress={handleCreateCategory}
                            disabled={!newCatName.trim() || isCreatingCategory}
                          >
                            {isCreatingCategory
                              ? <ActivityIndicator color="#fff" size="small" />
                              : <Text style={styles.newCatSaveBtnText}>Crear</Text>
                            }
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                    <TouchableOpacity
                      style={[styles.bulkApplyBtn, (!bulkCategoryId || categorySelectedIds.length === 0) && styles.saveBtnDisabled]}
                      onPress={handleBulkApply}
                      disabled={!bulkCategoryId || categorySelectedIds.length === 0}
                    >
                      <Text style={styles.bulkApplyBtnText}>Aplicar a seleccionados</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.stickyFooter}>
                    <TouchableOpacity
                      style={[styles.saveBtn, (selectedCount === 0 || isSaving) && styles.saveBtnDisabled]}
                      onPress={handleSave}
                      disabled={selectedCount === 0 || isSaving}
                    >
                      {isSaving
                        ? <ActivityIndicator color="#ffffff" />
                        : <Text style={styles.saveBtnText}>Guardar seleccionados ({selectedCount})</Text>
                      }
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </>
        )}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
  },
  title: { color: '#ffffff', fontSize: 17, fontWeight: '700' },
  closeBtn: { padding: 4, minWidth: 60 },
  closeBtnText: { color: '#9ca3af', fontSize: 15 },

  // Upload step
  dropZone: {
    borderWidth: 2,
    borderColor: '#374151',
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    marginBottom: 24,
  },
  dropZoneIcon: { fontSize: 48, marginBottom: 12 },
  dropZoneText: { color: '#d1d5db', fontSize: 16, fontWeight: '600', marginBottom: 4 },
  dropZoneHint: { color: '#6b7280', fontSize: 13 },
  thumbnailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  thumbnailWrapper: { position: 'relative' },
  thumbnail: { width: 90, height: 90, borderRadius: 8 },
  removeBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  addMoreBtn: {
    width: 90,
    height: 90,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#374151',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMoreText: { color: '#9ca3af', fontSize: 32 },
  sourceRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  sourceBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
  },
  sourceBtnText: { color: '#d1d5db', fontSize: 14, fontWeight: '600' },
  analyzeBtn: {
    backgroundColor: '#16a34a',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  analyzeBtnDisabled: { backgroundColor: '#374151' },
  analyzeBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  errorText: { color: '#f87171', fontSize: 13, marginBottom: 12, textAlign: 'center' },

  // Preview step
  emptyPreview: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 32,
  },
  emptyPreviewText: { color: '#9ca3af', fontSize: 15, textAlign: 'center' },
  rowCard: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
    padding: 14,
    marginBottom: 12,
    gap: 8,
  },
  rowCardDuplicate: {
    backgroundColor: 'rgba(153, 27, 27, 0.2)',
    borderColor: '#ef4444',
  },
  rowCardDuplicateDim: {
    backgroundColor: 'rgba(153, 27, 27, 0.1)',
    borderColor: '#991b1b',
    opacity: 0.7,
  },
  duplicateWarning: {
    color: '#f87171',
    fontSize: 12,
    marginBottom: 4,
  },
  rowCardAutoCategory: {
    backgroundColor: 'rgba(120, 80, 0, 0.2)',
    borderColor: '#f59e0b',
  },
  rowCardAutoCategoryDim: {
    backgroundColor: 'rgba(120, 80, 0, 0.1)',
    borderColor: '#92400e',
    opacity: 0.7,
  },
  autoCategoryWarning: {
    color: '#fbbf24',
    fontSize: 12,
    marginBottom: 4,
  },
  rowCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryModeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#374151',
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#16a34a', borderColor: '#16a34a' },
  checkboxTick: { color: '#fff', fontSize: 12, fontWeight: '700', lineHeight: 14 },
  checkboxLabel: { color: '#9ca3af', fontSize: 13 },
  bulkRowDescription: { color: '#f9fafb', fontSize: 12, fontWeight: '500' },
  bulkRowDate:        { color: '#6b7280', fontSize: 11 },
  bulkRowAmount:      { color: '#4ade80', fontSize: 12, fontWeight: '700' },
  deleteRowBtn: { color: '#6b7280', fontSize: 16, padding: 4 },
  fieldLabel: { color: '#9ca3af', fontSize: 12, marginBottom: 2 },
  input: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: '#f9fafb',
    fontSize: 14,
  },
  amountRow: { flexDirection: 'row', gap: 8 },
  amountField: { flex: 1 },
  currencyField: { width: 130 },
  currencyToggle: { flexDirection: 'row', gap: 6 },
  currencyBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
  },
  currencyBtnActive: { backgroundColor: '#16a34a22', borderColor: '#16a34a' },
  currencyBtnText: { color: '#9ca3af', fontSize: 12, fontWeight: '600' },
  currencyBtnTextActive: { color: '#4ade80' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
  },
  chipDot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { color: '#9ca3af', fontSize: 12, fontWeight: '500' },
  stickyFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    backgroundColor: '#111827',
  },
  saveBtn: {
    backgroundColor: '#16a34a',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnDisabled: { backgroundColor: '#374151' },
  saveBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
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
  categorizeBtnText: { color: '#4ade80', fontSize: 14, fontWeight: '600' },
  cancelBtnText: { color: '#9ca3af', fontSize: 14, fontWeight: '600' },
  bulkFooter: {
    padding: 16,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    backgroundColor: '#111827',
  },
  bulkFooterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bulkFooterCategories: { flexGrow: 0 },
  bulkCancelText: { color: '#9ca3af', fontSize: 14, fontWeight: '600' },
  bulkApplyBtn: {
    backgroundColor: '#16a34a',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  bulkApplyBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  addCatBtn: { alignSelf: 'flex-start', marginTop: 6 },
  addCatBtnText: { color: '#6366f1', fontSize: 13, fontWeight: '600' },
  newCatForm: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
    padding: 12,
    marginTop: 8,
    gap: 8,
  },
  newCatInput: {
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 6,
    color: '#f9fafb',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  colorSwatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  swatch: { width: 24, height: 24, borderRadius: 12 },
  swatchActive: { borderWidth: 2.5, borderColor: '#ffffff' },
  newCatActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  newCatCancel: { color: '#9ca3af', fontSize: 14 },
  newCatSaveBtn: { backgroundColor: '#2563eb', borderRadius: 6, paddingHorizontal: 14, paddingVertical: 7 },
  newCatSaveBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
})
