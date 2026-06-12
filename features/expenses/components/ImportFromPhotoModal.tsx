import { Ionicons } from '@expo/vector-icons'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { expensesApi } from '../api/expensesApi'
import { useExpenseCategories } from '../hooks/useExpenseCategories'
import { useExpenseSuperCategories } from '../hooks/useExpenseSuperCategories'
import { useCreateCategory } from '../hooks/useCreateCategory'
import { EditableExpenseRow } from '../types'
import { notifyExpensesChanged } from '../expensesStore'
import { ALL_IONICONS } from '../utils/allIonicons'
import { CategoryModal } from './CategoryModal'
import { ConfirmDialog, confirmStyles } from './ConfirmDialog'
import { ExpenseCardFields, cardStyles, currencySymbol, formatLongDate } from './ExpenseCardFields'

interface Props {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
  localCurrency: string
  onAddManual?: () => void
}

function todayIso(): string {
  return new Date().toISOString().split('T')[0]
}

function makeId(): string {
  return Math.random().toString(36).slice(2)
}

// Redimensiona/comprime la foto en el dispositivo antes de subirla: menos tokens de
// visión para OpenAI (procesa la imagen en mosaicos) y subida mucho más liviana.
const MAX_UPLOAD_WIDTH = 1500

export async function resizeForUpload(uri: string): Promise<string> {
  try {
    const ctx = ImageManipulator.manipulate(uri)
    ctx.resize({ width: MAX_UPLOAD_WIDTH }) // sin height → mantiene aspect ratio
    const rendered = await ctx.renderAsync()
    const out = await rendered.saveAsync({ compress: 0.7, format: SaveFormat.JPEG })
    return out.uri
  } catch {
    return uri // fallback: si falla el resize, usamos la original
  }
}

export function ImportFromPhotoModal({ visible, onClose, onSuccess, localCurrency, onAddManual }: Props) {
  const { categories } = useExpenseCategories()
  const { superCategories } = useExpenseSuperCategories()
  const { createCategory, isLoading: isCreatingCat } = useCreateCategory()
  const [showCreateCat, setShowCreateCat] = useState(false)
  const [step, setStep] = useState<'upload' | 'preview'>('upload')
  const [images, setImages] = useState<{ uri: string }[]>([])
  const [rows, setRows] = useState<EditableExpenseRow[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmNoCategoryVisible, setConfirmNoCategoryVisible] = useState(false)
  const [confirmDuplicateVisible, setConfirmDuplicateVisible] = useState(false)
  const [duplicateInfoVisible, setDuplicateInfoVisible] = useState(false)
  const [posibleDuplicateInfoVisible, setPosibleDuplicateInfoVisible] = useState(false)
  const [confirmPosibleDuplicateVisible, setConfirmPosibleDuplicateVisible] = useState(false)
  const cardOpacity = useRef(new Animated.Value(1)).current
  const cardTranslateY = useRef(new Animated.Value(0)).current
  const keyboardOffset = useRef(new Animated.Value(0)).current
  const catScrollRef = useRef<ScrollView | null>(null)
  const [posibleDuplicateExpense, setPosibleDuplicateExpense] = useState<EditableExpenseRow | null>(null)

  function handleClose() {
    setStep('upload')
    setImages([])
    setRows([])
    setCurrentIndex(0)
    setError(null)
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

  // Auto-scroll al chip de categoría seleccionada al cambiar de card
  useEffect(() => {
    const row = rows[currentIndex]
    if (!row?.categoryId || categories.length === 0) return
    const idx = categories.findIndex(c => String(c.id) === row.categoryId)
    if (idx < 0) return
    const half = Math.ceil(categories.length / 2)
    const col = idx < half ? idx : idx - half
    const chipColumn = 68 + 6 // chip width + gap
    const x = Math.max(0, col * chipColumn - 60)
    requestAnimationFrame(() => {
      catScrollRef.current?.scrollTo({ x, animated: true })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, rows, categories])

  // Subir el card cuando aparece el teclado para que el input siga visible
  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
    const showSub = Keyboard.addListener(showEvt, e => {
      Animated.timing(keyboardOffset, {
        toValue: -Math.min(e.endCoordinates.height - 80, 260),
        duration: 220,
        useNativeDriver: true,
      }).start()
    })
    const hideSub = Keyboard.addListener(hideEvt, () => {
      Animated.timing(keyboardOffset, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start()
    })
    return () => {
      showSub.remove()
      hideSub.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function pickFromGallery() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    })
    if (!result.canceled) {
      const uris = await Promise.all(result.assets.map(a => resizeForUpload(a.uri)))
      setImages(prev => [...prev, ...uris.map(uri => ({ uri }))])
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
      const uri = await resizeForUpload(result.assets[0].uri)
      setImages(prev => [...prev, { uri }])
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
            posibleDuplicateExpense: item.posibleDuplicateExpense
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

  function setCategory(catId: string) {
    setRows(prev => prev.map((r, i) => i === currentIndex
      ? { ...r, categoryId: catId, isAutoCategory: false }
      : r))
  }

  async function handleCreateCategory(
    name: string,
    _color: string | null,
    _icon: string | null,
    superCategoryId: number | null,
  ) {
    await createCategory({ name, superCategoryId, availableIcons: ALL_IONICONS }, newId => {
      setShowCreateCat(false)
      if (newId != null) setCategory(String(newId)) // auto-selecciona la categoría recién creada en el card actual
    })
  }

  function handleDiscardCurrent() {
    if (isProcessing) return
    setCurrentIndex(i => i + 1)
  }

  function handleReverseOrder() {
    if (isProcessing) return
    Animated.parallel([
      Animated.timing(cardOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(cardTranslateY, { toValue: 20, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      setRows(prev => {
        const processed = prev.slice(0, currentIndex)
        const remaining = prev.slice(currentIndex).reverse()
        return [...processed, ...remaining]
      })
      cardTranslateY.setValue(-20)
      Animated.parallel([
        Animated.timing(cardOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(cardTranslateY, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start()
    })
  }

  function handleSaveCurrent() {
    if (isProcessing) return
    const row = rows[currentIndex]
    if (!row) return
    if (row.isDuplicate) {
      setConfirmDuplicateVisible(true)
      return
    }
    if (row.posibleDuplicateExpense) {
      setPosibleDuplicateExpense(row)
      setConfirmPosibleDuplicateVisible(true)
      return
    }
    if (!row.categoryId) {
      setConfirmNoCategoryVisible(true)
      return
    }
    void persistCurrent()
  }

  async function persistCurrent() {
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
      notifyExpensesChanged()
      setCurrentIndex(i => i + 1)
    } catch {
      setError('No se pudo guardar este gasto. Intentá de nuevo.')
    } finally {
      setIsProcessing(false)
    }
  }

  const currentRow: EditableExpenseRow | undefined = rows[currentIndex]
  const progress = rows.length > 0 ? ((currentIndex + 1) / rows.length) * 100 : 0

  function renderPosibleDuplicateBody() {
    return (
      <>
        <View style={[confirmStyles.confirmIconWrap, confirmStyles.confirmIconWrapWarning]}>
          <Ionicons name="alert-circle-outline" size={28} color="#fbbf24" />
        </View>
        <Text style={confirmStyles.confirmTitle}>Posible Duplicado</Text>
        <Text style={confirmStyles.confirmMessage}>
          Hay un gasto guardado con el mismo monto y una fecha cercana. Revisalo antes de guardar.
        </Text>

        <View style={styles.compareWrap}>
          <View style={[styles.compareCard, styles.compareCardImported]}>
            <View style={styles.compareLabelRow}>
              <Ionicons name="cloud-upload-outline" size={11} color="#fbbf24" />
              <Text style={styles.compareLabelImported}>Importado</Text>
            </View>
            <Text style={styles.compareDesc} numberOfLines={2}>
              {posibleDuplicateExpense?.description || '—'}
            </Text>
            <View style={styles.compareMetaRow}>
              <View style={styles.compareMetaItem}>
                <Ionicons name="calendar-outline" size={11} color="#94a3b8" />
                <Text style={styles.compareMetaText}>
                  {posibleDuplicateExpense?.date ? formatLongDate(posibleDuplicateExpense.date) : '—'}
                </Text>
              </View>
              <Text style={styles.compareAmount}>
                {currencySymbol(posibleDuplicateExpense?.currency || 'USD')} {posibleDuplicateExpense?.amount || '0'}
              </Text>
            </View>
          </View>

          <View style={styles.compareDivider}>
            <View style={styles.compareDividerLine} />
            <View style={styles.compareDividerBadge}>
              <Ionicons name="git-compare-outline" size={12} color="#6E727D" />
            </View>
            <View style={styles.compareDividerLine} />
          </View>

          <View style={[styles.compareCard, styles.compareCardExisting]}>
            <View style={styles.compareLabelRow}>
              <Ionicons name="checkmark-circle-outline" size={11} color="#94a3b8" />
              <Text style={styles.compareLabelExisting}>Ya guardado</Text>
            </View>
            <Text style={styles.compareDesc} numberOfLines={2}>
              {posibleDuplicateExpense?.posibleDuplicateExpense?.description || '—'}
            </Text>
            <View style={styles.compareMetaRow}>
              <View style={styles.compareMetaItem}>
                <Ionicons name="calendar-outline" size={11} color="#94a3b8" />
                <Text style={styles.compareMetaText}>
                  {posibleDuplicateExpense?.posibleDuplicateExpense?.date
                    ? formatLongDate(posibleDuplicateExpense.posibleDuplicateExpense.date.slice(0, 10))
                    : '—'}
                </Text>
              </View>
              <Text style={styles.compareAmount}>
                {currencySymbol(posibleDuplicateExpense?.posibleDuplicateExpense?.currency || posibleDuplicateExpense?.currency || 'USD')}{' '}
                {posibleDuplicateExpense?.posibleDuplicateExpense?.amount ?? '0'}
              </Text>
            </View>
          </View>
        </View>
      </>
    )
  }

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

            {onAddManual && (
              <>
                <View style={styles.manualDivider}>
                  <View style={styles.manualDividerLine} />
                  <Text style={styles.manualDividerText}>o</Text>
                  <View style={styles.manualDividerLine} />
                </View>
                <TouchableOpacity style={styles.manualBtn} onPress={onAddManual} activeOpacity={0.7}>
                  <Ionicons name="create-outline" size={18} color="#d1d5db" />
                  <Text style={styles.manualBtnText}>Agregar manualmente</Text>
                </TouchableOpacity>
              </>
            )}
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
              <Animated.View
                style={[
                  styles.cardStackContainer,
                  { transform: [{ translateY: keyboardOffset }] },
                ]}
              >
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

                <Animated.View
                  style={[
                    cardStyles.cardCurrent,
                    cardStyles.cardFill,
                    { opacity: cardOpacity, transform: [{ translateY: cardTranslateY }] },
                  ]}
                >
                  <ExpenseCardFields
                    value={{
                      description: currentRow.description,
                      amount: currentRow.amount,
                      currency: currentRow.currency,
                      date: currentRow.date,
                      categoryId: currentRow.categoryId,
                      detail: currentRow.detail,
                    }}
                    onChange={updateCurrentRow}
                    onToggleCategory={setCategory}
                    onCreateCategory={() => setShowCreateCat(true)}
                    categories={categories}
                    localCurrency={localCurrency}
                    catScrollRef={catScrollRef}
                    headerRight={
                      <>
                        {currentRow.isDuplicate && (
                          <TouchableOpacity
                            style={styles.duplicateTag}
                            onPress={() => setDuplicateInfoVisible(true)}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.duplicateTagText}>Duplicado </Text>
                            <Ionicons name="information-circle-outline" size={13} color="#fca5a5" />
                          </TouchableOpacity>
                        )}
                        {currentRow.posibleDuplicateExpense != null && (
                          <TouchableOpacity
                            style={styles.posibleDuplicateTag}
                            onPress={() => {
                              setPosibleDuplicateInfoVisible(true)
                              setPosibleDuplicateExpense(currentRow)
                            }}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.posibleDuplicateTagText}>Posible Duplicado </Text>
                            <Ionicons name="information-circle-outline" size={13} color="#fbbf24" />
                          </TouchableOpacity>
                        )}
                      </>
                    }
                    categoryHint={
                      currentRow.isAutoCategory && currentRow.categoryId ? (
                        <View style={styles.autoCategoryHint}>
                          <Ionicons name="sparkles-outline" size={10} color="#a78bfa" />
                          <Text style={styles.autoCategoryHintText}>Asignada automáticamente</Text>
                        </View>
                      ) : null
                    }
                  />
                </Animated.View>
              </Animated.View>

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

      <ConfirmDialog
        visible={confirmNoCategoryVisible}
        onClose={() => setConfirmNoCategoryVisible(false)}
        icon="alert-circle"
        iconSize={32}
        title="Sin categoría"
        message="Este gasto no tiene categoría asignada. ¿Querés guardarlo igual?"
        confirmLabel="Guardar igual"
        onConfirm={() => {
          setConfirmNoCategoryVisible(false)
          void persistCurrent()
        }}
      />

      <Modal
        visible={confirmDuplicateVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDuplicateVisible(false)}
      >
        <View style={confirmStyles.confirmBackdrop}>
          <View style={confirmStyles.confirmCard}>
            <View style={[confirmStyles.confirmIconWrap, confirmStyles.confirmIconWrapDanger]}>
              <Ionicons name="copy-outline" size={28} color="#fca5a5" />
            </View>
            <Text style={confirmStyles.confirmTitle}>Gasto Duplicado</Text>
            <Text style={confirmStyles.confirmMessage}>
              Ya tienes un gasto guardado con la misma descripción, monto y fecha. ¿Quieres guardarlo igual?
            </Text>
            <View style={confirmStyles.confirmActions}>
              <TouchableOpacity
                style={[confirmStyles.confirmBtn, confirmStyles.confirmBtnGhost]}
                onPress={() => setConfirmDuplicateVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={confirmStyles.confirmBtnGhostText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[confirmStyles.confirmBtn, confirmStyles.confirmBtnDanger]}
                onPress={() => {
                  setConfirmDuplicateVisible(false)
                  const row = rows[currentIndex]
                  if (row?.posibleDuplicateExpense) {
                    setPosibleDuplicateExpense(row)
                    setConfirmPosibleDuplicateVisible(true)
                  } else if (!row?.categoryId) {
                    setConfirmNoCategoryVisible(true)
                  } else {
                    void persistCurrent()
                  }
                }}
                activeOpacity={0.7}
              >
                <Text style={confirmStyles.confirmBtnDangerText}>Guardar igual</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={duplicateInfoVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDuplicateInfoVisible(false)}
      >
        <View style={confirmStyles.confirmBackdrop}>
          <View style={confirmStyles.confirmCard}>
            <View style={[confirmStyles.confirmIconWrap, confirmStyles.confirmIconWrapDanger]}>
              <Ionicons name="warning-outline" size={28} color="#fca5a5" />
            </View>
            <Text style={confirmStyles.confirmTitle}>Gasto Duplicado</Text>
            <Text style={confirmStyles.confirmMessage}>
              Ya tienes un gasto guardado con la misma descripción, monto y fecha.
            </Text>
            <View style={confirmStyles.confirmActions}>
              <TouchableOpacity
                style={[confirmStyles.confirmBtn, confirmStyles.confirmBtnPrimary, { width: '100%' }]}
                onPress={() => setDuplicateInfoVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={confirmStyles.confirmBtnPrimaryText}>Entendido</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={posibleDuplicateInfoVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPosibleDuplicateInfoVisible(false)}
      >
        <View style={confirmStyles.confirmBackdrop}>
          <View style={confirmStyles.confirmCard}>
            {renderPosibleDuplicateBody()}
            <TouchableOpacity
              style={[confirmStyles.confirmBtn, confirmStyles.confirmBtnPrimary, { flex: 0, width: '100%' }]}
              onPress={() => setPosibleDuplicateInfoVisible(false)}
              activeOpacity={0.7}
            >
              <Text style={confirmStyles.confirmBtnPrimaryText}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={confirmPosibleDuplicateVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmPosibleDuplicateVisible(false)}
      >
        <View style={confirmStyles.confirmBackdrop}>
          <View style={confirmStyles.confirmCard}>
            {renderPosibleDuplicateBody()}
            <View style={confirmStyles.confirmActions}>
              <TouchableOpacity
                style={[confirmStyles.confirmBtn, confirmStyles.confirmBtnGhost]}
                onPress={() => setConfirmPosibleDuplicateVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={confirmStyles.confirmBtnGhostText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[confirmStyles.confirmBtn, confirmStyles.confirmBtnWarning]}
                onPress={() => {
                  setConfirmPosibleDuplicateVisible(false)
                  if (!rows[currentIndex]?.categoryId) {
                    setConfirmNoCategoryVisible(true)
                  } else {
                    void persistCurrent()
                  }
                }}
                activeOpacity={0.7}
              >
                <Text style={confirmStyles.confirmBtnWarningText}>Guardar igual</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <CategoryModal
        visible={showCreateCat}
        superCategories={superCategories}
        onClose={() => setShowCreateCat(false)}
        onSave={handleCreateCategory}
        isLoading={isCreatingCat}
        takenColors={new Set(categories.map(c => c.color.toLowerCase()))}
      />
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
  manualDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 16,
  },
  manualDividerLine: { flex: 1, height: 1, backgroundColor: '#212835' },
  manualDividerText: { color: '#6b7280', fontSize: 12, fontWeight: '500' },
  manualBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#374151',
    backgroundColor: 'transparent',
  },
  manualBtnText: { color: '#d1d5db', fontSize: 15, fontWeight: '600' },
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
  duplicateTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ef44441a',
    borderWidth: 1,
    borderColor: '#ef444466',
    borderRadius: 9,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  duplicateTagText: { color: '#fca5a5', fontSize: 11, fontWeight: '600' },
  menuBtn: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  posibleDuplicateTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#f59e0b1a',
    borderWidth: 1,
    borderColor: '#f59e0b66',
    borderRadius: 9,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  posibleDuplicateTagText: { color: '#fbbf24', fontSize: 11, fontWeight: '600' },
  autoCategoryHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    backgroundColor: '#a78bfa1a',
    borderWidth: 1,
    borderColor: '#a78bfa66',
    marginTop: 8,
  },
  autoCategoryHintText: {
    color: '#a78bfa',
    fontSize: 10,
    fontWeight: '600',
  },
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

  compareWrap: {
    width: '100%',
    marginBottom: 16,
  },
  compareCard: {
    backgroundColor: '#161D29',
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  compareCardImported: {
    borderColor: '#fbbf2466',
  },
  compareCardExisting: {
    borderColor: '#212835',
  },
  compareLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  compareLabelImported: {
    color: '#fbbf24',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  compareLabelExisting: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  compareDesc: {
    color: '#e5e7eb',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  compareMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compareMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  compareMetaText: {
    color: '#94a3b8',
    fontSize: 11,
  },
  compareAmount: {
    color: '#4765BD',
    fontSize: 14,
    fontWeight: '700',
  },
  compareDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 8,
  },
  compareDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#212835',
  },
  compareDividerBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#161D29',
    borderWidth: 1,
    borderColor: '#212835',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
