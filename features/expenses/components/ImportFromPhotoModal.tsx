import { useEffect, useState } from 'react'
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
import { Ionicons } from '@expo/vector-icons'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import { useExpenseCategories } from '../hooks/useExpenseCategories'
import { expensesApi } from '../api/expensesApi'
import { EditableExpenseRow } from '../types'
import { CategoryIcon } from './CategoryIcon'
import { ExpenseCategory } from '../api/expenseCategoriesApi'

interface Props {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
  localCurrency: string
}

const MONTHS_ES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', MXN: 'MX$', PEN: 'S/', COP: '$', ARS: '$', BRL: 'R$',
  CLP: '$', BOB: 'Bs.', UYU: '$U', PYG: '₲', GTQ: 'Q', HNL: 'L',
  NIO: 'C$', CRC: '₡', DOP: 'RD$', EUR: '€', GBP: '£',
}

function currencySymbol(code: string): string {
  return CURRENCY_SYMBOLS[code] ?? code
}

function todayIso(): string {
  return new Date().toISOString().split('T')[0]
}

function makeId(): string {
  return Math.random().toString(36).slice(2)
}

function formatLongDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return `${d.getDate()} ${MONTHS_ES[d.getMonth()]} ${d.getFullYear()}`
}

function chunkInTwo<T>(arr: T[]): [T[], T[]] {
  const half = Math.ceil(arr.length / 2)
  return [arr.slice(0, half), arr.slice(half)]
}

function CategoryChip({ cat, active, onPress }: { cat: ExpenseCategory; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[
        styles.catChip,
        active && {
          backgroundColor: cat.color + '22',
          borderColor: cat.color,
          borderWidth: 2,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <CategoryIcon icon={cat.icon} color={cat.color} size={32} />
      <Text
        style={[styles.catChipLabel, active && { color: cat.color, fontWeight: '700' }]}
        numberOfLines={2}
      >
        {cat.name}
      </Text>
    </TouchableOpacity>
  )
}

export function ImportFromPhotoModal({ visible, onClose, onSuccess, localCurrency }: Props) {
  const { categories } = useExpenseCategories()
  const [step, setStep] = useState<'upload' | 'preview'>('upload')
  const [images, setImages] = useState<{ uri: string }[]>([])
  const [rows, setRows] = useState<EditableExpenseRow[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pickerVisible, setPickerVisible] = useState(false)

  function handleClose() {
    setStep('upload')
    setImages([])
    setRows([])
    setCurrentIndex(0)
    setError(null)
    setPickerVisible(false)
    onClose()
  }

  // Auto-cerrar cuando termina el último gasto
  useEffect(() => {
    if (step === 'preview' && rows.length > 0 && currentIndex >= rows.length) {
      onSuccess()
      handleClose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, rows.length, step])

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
      setCurrentIndex(0)
      setStep('preview')
    } catch {
      setError('Error al analizar las imágenes. Intenta de nuevo.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  function updateCurrentRow(field: keyof EditableExpenseRow, value: string | boolean | number[]) {
    setRows(prev => prev.map((r, i) => i === currentIndex ? { ...r, [field]: value } as EditableExpenseRow : r))
  }

  function handleDiscardCurrent() {
    if (isProcessing) return
    setCurrentIndex(i => i + 1)
  }

  function handleReverseOrder() {
    if (isProcessing) return
    setRows(prev => {
      const processed = prev.slice(0, currentIndex)
      const remaining = prev.slice(currentIndex).reverse()
      return [...processed, ...remaining]
    })
  }

  async function handleSaveCurrent() {
    if (isProcessing) return
    const row = rows[currentIndex]
    if (!row) return
    setIsProcessing(true)
    setError(null)
    try {
      await expensesApi.bulkCreateExpenses([{
        description: row.description.trim(),
        amount: parseFloat(row.amount) || 0,
        date: new Date(row.date + 'T00:00:00').toISOString(),
        currency: row.currency,
        categoryId: row.categoryId ? parseInt(row.categoryId) : undefined,
        detail: row.detail.trim() || undefined,
      }])
      setCurrentIndex(i => i + 1)
    } catch {
      setError('No se pudo guardar este gasto. Intentá de nuevo.')
    } finally {
      setIsProcessing(false)
    }
  }

  const currentRow: EditableExpenseRow | undefined = rows[currentIndex]
  const progress = rows.length > 0 ? ((currentIndex + 1) / rows.length) * 100 : 0
  const [catRow1, catRow2] = chunkInTwo(categories)

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header solo para upload */}
        {step === 'upload' && (
          <View style={styles.header}>
            <View style={{ width: 60 }} />
            <Text style={styles.title}>Importar desde foto</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Header minimal para preview: solo X arriba a la derecha */}
        {step === 'preview' && (
          <View style={styles.previewMinimalHeader}>
            <TouchableOpacity onPress={() => setStep('upload')} style={styles.minimalIconBtn}>
              <Ionicons name="chevron-back" size={22} color="#94a3b8" />
            </TouchableOpacity>
            <View style={{ flex: 1 }} />
            <TouchableOpacity onPress={handleClose} style={styles.minimalIconBtn}>
              <Ionicons name="close" size={22} color="#94a3b8" />
            </TouchableOpacity>
          </View>
        )}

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
          rows.length === 0 ? (
            <View style={styles.emptyPreview}>
              <Text style={styles.emptyPreviewText}>No se encontraron gastos en las imágenes.</Text>
              <TouchableOpacity onPress={() => setStep('upload')} style={styles.sourceBtn}>
                <Text style={styles.sourceBtnText}>Volver</Text>
              </TouchableOpacity>
            </View>
          ) : currentRow ? (
            <>
              {/* Tinder header */}
              <View style={styles.tinderHeader}>
                <TouchableOpacity
                  style={styles.reorderBtn}
                  onPress={handleReverseOrder}
                  disabled={isProcessing}
                  activeOpacity={0.7}
                >
                  <Ionicons name="swap-vertical" size={18} color="#a78bfa" />
                  <Text style={styles.reorderBtnText}>Orden</Text>
                </TouchableOpacity>
                <Text style={styles.tinderHeaderProgress}>{currentIndex + 1} de {rows.length}</Text>
              </View>
              <View style={styles.progressBarTrack}>
                <View style={[styles.progressBarFill, { width: `${progress}%` as any }]} />
              </View>

              {/* Stack de cards (asoman arriba como mazo de cartas) */}
              <View style={styles.cardStackContainer}>
                {[5, 4, 3, 2, 1].map(offset => {
                  const idx = currentIndex + offset
                  if (idx >= rows.length) return null
                  return (
                    <View
                      key={`behind-${idx}`}
                      pointerEvents="none"
                      style={[
                        styles.cardBehind,
                        {
                          transform: [
                            { translateY: -offset * 14 },
                            { scale: 1 - offset * 0.04 },
                          ],
                          opacity: 1 - offset * 0.13,
                        },
                      ]}
                    />
                  )
                })}

                <View style={styles.cardCurrent}>
                  <View style={styles.cardContent}>
                  {/* Card header: fecha centrada + menú absolute a la derecha */}
                  <View style={styles.cardHeader}>
                    <TouchableOpacity onPress={() => setPickerVisible(true)} style={styles.dateChip}>
                      <Ionicons name="calendar-outline" size={11} color="#6E727D" />
                      <Text style={styles.dateChipText}>{formatLongDate(currentRow.date)}</Text>
                      <Ionicons name="chevron-down" size={10} color="#6E727D" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuBtnAbsolute}>
                      <Ionicons name="ellipsis-horizontal" size={16} color="#94a3b8" />
                    </TouchableOpacity>
                  </View>

                  {pickerVisible && (
                    <DateTimePicker
                      value={new Date(currentRow.date + 'T00:00:00')}
                      mode="date"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      onChange={(_: DateTimePickerEvent, selected?: Date) => {
                        if (Platform.OS === 'android') setPickerVisible(false)
                        if (selected) updateCurrentRow('date', selected.toISOString().split('T')[0])
                      }}
                    />
                  )}
                  {pickerVisible && Platform.OS === 'ios' && (
                    <TouchableOpacity onPress={() => setPickerVisible(false)} style={styles.dateConfirmBtn}>
                      <Text style={styles.dateConfirmText}>Listo</Text>
                    </TouchableOpacity>
                  )}

                  {/* Descripción */}
                  <Text style={styles.cardLabel}>Descripción</Text>
                  <View style={styles.inputWithIcon}>
                    <TextInput
                      style={[styles.cardLargeInput, styles.inputWithPencilField]}
                      value={currentRow.description}
                      onChangeText={v => updateCurrentRow('description', v)}
                      placeholderTextColor="#6b7280"
                      placeholder="Descripción"
                    />
                    <Ionicons name="pencil-sharp" size={14} color="#64748b" style={styles.inputPencil} />
                  </View>

                  {/* Monto */}
                  <Text style={[styles.cardLabel, { marginTop: 6 }]}>Monto</Text>
                  <View style={styles.amountRow}>
                    <Text style={styles.amountSymbol}>{currencySymbol(currentRow.currency)}</Text>
                    <TextInput
                      style={[styles.cardLargeInput, styles.amountInput, styles.amountInputField]}
                      value={currentRow.amount}
                      onChangeText={v => updateCurrentRow('amount', v)}
                      keyboardType="decimal-pad"
                      placeholderTextColor="#6b728055"
                      placeholder="0.00"
                    />
                    <Ionicons name="pencil-sharp" size={14} color="#64748b" style={styles.inputPencil} />
                  </View>
                  <View style={styles.currencyToggle}>
                    <TouchableOpacity
                      style={[styles.currencyBtn, currentRow.currency === localCurrency && styles.currencyBtnActive]}
                      onPress={() => updateCurrentRow('currency', localCurrency)}
                    >
                      <Text style={[styles.currencyBtnText, currentRow.currency === localCurrency && styles.currencyBtnTextActive]}>
                        {localCurrency}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.currencyBtn, currentRow.currency === 'USD' && styles.currencyBtnActive]}
                      onPress={() => updateCurrentRow('currency', 'USD')}
                    >
                      <Text style={[styles.currencyBtnText, currentRow.currency === 'USD' && styles.currencyBtnTextActive]}>
                        USD
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Categoría: 2 filas con scroll horizontal */}
                  <Text style={[styles.cardLabel, { marginTop: 10 }]}>Categoría</Text>
                  {categories.length === 0 ? (
                    <Text style={styles.noCategoriesHint}>No hay categorías. Crealas desde la pantalla principal.</Text>
                  ) : (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.catScrollContent}
                    >
                      <View style={styles.catGrid}>
                        <View style={styles.catRow}>
                          {catRow1.map(c => (
                            <CategoryChip
                              key={c.id}
                              cat={c}
                              active={currentRow.categoryId === String(c.id)}
                              onPress={() => updateCurrentRow('categoryId', currentRow.categoryId === String(c.id) ? '' : String(c.id))}
                            />
                          ))}
                        </View>
                        {catRow2.length > 0 && (
                          <View style={styles.catRow}>
                            {catRow2.map(c => (
                              <CategoryChip
                                key={c.id}
                                cat={c}
                                active={currentRow.categoryId === String(c.id)}
                                onPress={() => updateCurrentRow('categoryId', currentRow.categoryId === String(c.id) ? '' : String(c.id))}
                              />
                            ))}
                          </View>
                        )}
                      </View>
                    </ScrollView>
                  )}

                  {/* Detalle */}
                  <Text style={[styles.cardLabel, { marginTop: 10 }]}>Detalle (opcional)</Text>
                  <View style={styles.inputWithIcon}>
                    <TextInput
                      style={[styles.detailInput, styles.inputWithPencilField]}
                      value={currentRow.detail}
                      onChangeText={v => updateCurrentRow('detail', v)}
                      placeholderTextColor="#5B616E"
                      placeholder="Detalle adicional"
                    />
                    <Ionicons name="pencil-sharp" size={14} color="#64748b" style={styles.inputPencilCentered} />
                  </View>
                  </View>
                </View>
              </View>

              {/* Footer con botones grandes */}
              {error && <Text style={styles.errorText}>{error}</Text>}
              <View style={styles.actionButtons}>
                <View style={styles.actionItem}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.discardBtn, isProcessing && { opacity: 0.5 }]}
                    onPress={handleDiscardCurrent}
                    disabled={isProcessing}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="close" size={26} color="#ef4444" />
                  </TouchableOpacity>
                  <Text style={styles.actionLabel}>Descartar</Text>
                </View>
                <View style={styles.actionItem}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.saveBtnTinder, isProcessing && { opacity: 0.5 }]}
                    onPress={handleSaveCurrent}
                    disabled={isProcessing}
                    activeOpacity={0.7}
                  >
                    {isProcessing
                      ? <ActivityIndicator color="#10b981" />
                      : <Ionicons name="checkmark" size={26} color="#10b981" />
                    }
                  </TouchableOpacity>
                  <Text style={styles.actionLabel}>Guardar</Text>
                </View>
              </View>
            </>
          ) : null
        )}
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a111d' },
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
  previewMinimalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  minimalIconBtn: { padding: 6 },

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
  errorText: { color: '#f87171', fontSize: 13, marginVertical: 8, textAlign: 'center' },

  // Preview step (Tinder)
  emptyPreview: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  emptyPreviewText: { color: '#9ca3af', fontSize: 15, textAlign: 'center' },

  tinderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  reorderBtn: {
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
  reorderBtnText: { color: '#a78bfa', fontSize: 12, fontWeight: '600' },
  tinderHeaderProgress: { color: '#414755', fontSize: 13 },
  progressBarTrack: {
    marginHorizontal: 20,
    height: 4,
    backgroundColor: '#1f2937',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: { height: '100%', backgroundColor: '#a78bfa', borderRadius: 2 },

  cardStackContainer: {
    flex: 1,
    marginHorizontal: 24,
    marginTop: 50,
    marginBottom: 4,
    position: 'relative',
  },
  cardBehind: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0a111d',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    shadowColor: '#a78bfa',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  cardCurrent: {
    flex: 1,
    backgroundColor: '#0a111d',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#a78bfa',
    overflow: 'hidden',
    shadowColor: '#a78bfa',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 12,
  },
  cardContent: { flex: 1, padding: 16 },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    position: 'relative',
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#222734',
    borderWidth: 1,
    borderColor: '#42475D',
    borderRadius: 9,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  dateChipText: { color: '#6E727D', fontSize: 11, fontWeight: '500' },
  menuBtn: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  menuBtnAbsolute: {
    position: 'absolute',
    right: 0,
    top: 0,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  dateConfirmBtn: { paddingVertical: 8, alignItems: 'center', marginBottom: 8 },
  dateConfirmText: { color: '#a78bfa', fontSize: 15, fontWeight: '600' },

  cardLabel: { color: '#606272', fontSize: 11, fontWeight: '500', marginBottom: 4, marginTop: 2 },
  inputWithIcon: {
    position: 'relative',
    justifyContent: 'center',
  },
  inputWithPencilField: { paddingRight: 24 },
  inputPencil: {
    position: 'absolute',
    right: 4,
    top: 4,
  },
  inputPencilCentered: {
    position: 'absolute',
    right: 10,
    top: '50%',
    marginTop: -7,
  },
  cardLargeInput: {
    color: '#ADAEB4',
    fontSize: 22,
    fontWeight: '700',
    paddingVertical: 4,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#212835',
  },
  amountInput: { color: '#4765BD', fontSize: 28 },
  amountRow: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#212835',
    marginBottom: 4,
  },
  amountSymbol: {
    color: '#4765BD',
    fontSize: 28,
    fontWeight: '700',
    marginRight: 4,
  },
  amountInputField: {
    flex: 1,
    paddingRight: 24,
    borderBottomWidth: 0,
    marginBottom: 0,
  },
  currencyHint: { color: '#5B6170', fontSize: 11, marginBottom: 2 },
  currencyToggle: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
    marginBottom: 2,
  },
  currencyBtn: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
  },
  currencyBtnActive: {
    backgroundColor: '#a78bfa1a',
    borderColor: '#a78bfa66',
  },
  currencyBtnText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#5B6170',
  },
  currencyBtnTextActive: {
    color: '#a78bfa',
    fontWeight: '700',
  },
  detailInput: {
    color: '#ADAEB4',
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
    borderRadius: 6,
  },

  // Category chips (vertical: icon arriba, label abajo)
  catScrollContent: { paddingVertical: 2 },
  catGrid: { flexDirection: 'column', gap: 6 },
  catRow: { flexDirection: 'row', gap: 6 },
  catChip: {
    width: 68,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
    alignItems: 'center',
    gap: 4,
  },
  catChipLabel: { color: '#9ca3af', fontSize: 9, textAlign: 'center', minHeight: 22, lineHeight: 11 },
  noCategoriesHint: { color: '#6b7280', fontSize: 13, fontStyle: 'italic' },

  swipeHint: {
    color: '#444B5E',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 1.2,
    marginTop: 12,
    marginBottom: 4,
  },

  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 32,
    paddingTop: 10,
    paddingBottom: 10,
  },
  actionItem: { alignItems: 'center', gap: 4 },
  actionBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  discardBtn: { backgroundColor: '#ef444422', borderColor: '#ef4444' },
  saveBtnTinder: { backgroundColor: '#10b98122', borderColor: '#10b981' },
  actionLabel: { color: '#94a3b8', fontSize: 11, fontWeight: '600' },
})
