import { Ionicons } from '@expo/vector-icons'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { GradientIcon } from '@/components/GradientIcon'
import { useAiConsent } from '@/features/aiConsent/useAiConsent'
import { EmailSyncHint } from '@/features/emailForwarding/components/EmailSyncHint'
import { expensesApi } from '../api/expensesApi'
import { ExpenseTemplate } from '../api/expenseTemplatesApi'
import { useExpenseCategories } from '../hooks/useExpenseCategories'
import { EditableExpenseRow } from '../types'
import { notifyExpensesChanged } from '../expensesStore'
import { toLocalIsoDate } from '../utils/periodRange'
import { ExpenseCardDeck } from './ExpenseCardDeck'
import { ExpenseTemplatesBar } from './ExpenseTemplatesBar'

interface Props {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
  localCurrency: string
  /**
   * Si se pasa, se abre en "Agregar gasto": elegir entre el alta manual y una foto, con las plantillas y la
   * sugerencia de sincronizar el correo.
   */
  onAddManual?: () => void
  /** Abre directo en la foto (p. ej. desde el "Desde foto" del alta manual). */
  startAtPhoto?: boolean
  /** Si se pasa, muestra las plantillas: elegir una abre el alta manual con ella aplicada. */
  onUseTemplate?: (template: ExpenseTemplate) => void
  /** Si se pasa, muestra la sugerencia de sincronizar el correo (si no lo sincronizó) y abre esa pantalla. */
  onOpenEmailSync?: () => void
}

function todayIso(): string {
  return toLocalIsoDate(new Date())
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

export function ImportFromPhotoModal({ visible, onClose, onSuccess, localCurrency, onAddManual, startAtPhoto, onUseTemplate, onOpenEmailSync }: Props) {
  const { categories } = useExpenseCategories()
  const firstStep = onAddManual && !startAtPhoto ? 'choose' : 'upload'
  const [step, setStep] = useState<'choose' | 'upload' | 'preview'>(firstStep)
  const [images, setImages] = useState<{ uri: string }[]>([])
  const [rows, setRows] = useState<EditableExpenseRow[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const aiConsent = useAiConsent()

  useEffect(() => {
    if (visible) setStep(firstStep)
  }, [visible, firstStep])

  function handleClose() {
    setStep(firstStep)
    setImages([])
    setRows([])
    setError(null)
    onClose()
  }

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
    // Las fotos las lee la IA: la primera vez se pide el permiso.
    if (!(await aiConsent.ensure())) return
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
      setStep('preview')
    } catch {
      setError('Error al analizar las imágenes. Intenta de nuevo.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  async function saveRow(row: EditableExpenseRow) {
    await expensesApi.bulkCreateExpenses([{
      description: row.description.trim(),
      amount: parseFloat(row.amount) || 0,
      date: new Date(row.date + 'T00:00:00').toISOString(),
      currency: row.currency,
      categoryId: row.categoryId ? parseInt(row.categoryId) : undefined,
      detail: row.detail.trim() || undefined,
      paymentMethodId: row.paymentMethodId ? parseInt(row.paymentMethodId) : undefined,
    }])
    notifyExpensesChanged()
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <LinearGradient
        colors={['#000614', '#071734']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.flex}
      >
      <SafeAreaView style={styles.safeArea}>
        {/* Header para elegir y para la foto (desde "Agregar gasto", con la flecha para volver) */}
        {(step === 'choose' || step === 'upload') && (
          <View style={styles.header}>
            {step === 'upload' && firstStep === 'choose' ? (
              <TouchableOpacity onPress={() => setStep('choose')} style={styles.backBtn}>
                <Ionicons name="chevron-back" size={22} color="#9ca3af" />
              </TouchableOpacity>
            ) : (
              <View style={{ width: 60 }} />
            )}
            <Text style={styles.title}>{step === 'choose' ? 'Agregar gasto' : 'Importar desde foto'}</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#9ca3af" />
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

        {/* ─── STEP: CHOOSE ─── */}
        {step === 'choose' && (
          <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent}>
            {/* El alta manual va primero, en verde: es lo que más se usa. */}
            <TouchableOpacity style={styles.manualBtn} onPress={onAddManual} activeOpacity={0.85}>
              <Ionicons name="create-outline" size={20} color="#ffffff" />
              <Text style={styles.manualBtnText}>Agregar manualmente</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.photoBtn} onPress={() => setStep('upload')} activeOpacity={0.85}>
              <Ionicons name="camera-outline" size={20} color="#e5e7eb" />
              <Text style={styles.photoBtnText}>Desde una foto</Text>
            </TouchableOpacity>
            {/* Lo más rápido para un gasto frecuente: tocar la plantilla y poner el monto. */}
            {onUseTemplate && (
              <ExpenseTemplatesBar
                description=""
                categoryId=""
                categories={categories}
                onApply={onUseTemplate}
                allowSave={false}
              />
            )}
            {onOpenEmailSync && <EmailSyncHint active={visible} onOpen={onOpenEmailSync} />}
          </ScrollView>
        )}

        {/* ─── STEP: UPLOAD ─── */}
        {step === 'upload' && (
          <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent}>
            {images.length === 0 ? (
              <TouchableOpacity style={styles.dropZone} onPress={pickFromGallery}>
                <View style={styles.dropZoneIcon}>
                  <GradientIcon name="camera-outline" size={48} />
                </View>
                <Text style={styles.dropZoneText}>Toca para seleccionar fotos</Text>
                <Text style={styles.dropZoneHint}>o usa los botones de abajo</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.thumbnailGrid}>
                {images.map((img, idx) => (
                  <View key={idx} style={styles.thumbnailWrapper}>
                    <Image source={{ uri: img.uri }} style={styles.thumbnail} />
                    <TouchableOpacity style={styles.removeBadge} onPress={() => removeImage(idx)}>
                      <Ionicons name="close" size={13} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity style={styles.addMoreBtn} onPress={pickFromGallery}>
                  <GradientIcon name="add" size={32} />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.sourceRow}>
              <TouchableOpacity style={styles.sourceBtn} onPress={pickFromCamera}>
                <GradientIcon name="camera-outline" size={18} />
                <Text style={styles.sourceBtnText}>Cámara</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sourceBtn} onPress={pickFromGallery}>
                <GradientIcon name="images-outline" size={18} />
                <Text style={styles.sourceBtnText}>Galería</Text>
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
                : (
                  <View style={styles.analyzeBtnContent}>
                    <Ionicons name="sparkles-outline" size={16} color="#ffffff" />
                    <Text style={styles.analyzeBtnText}>Analizar ({images.length} foto{images.length !== 1 ? 's' : ''})</Text>
                  </View>
                )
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
          ) : (
            <ExpenseCardDeck
              rows={rows}
              localCurrency={localCurrency}
              onSave={saveRow}
              onFinish={() => {
                onSuccess()
                handleClose()
              }}
            />
          )
        )}
      </SafeAreaView>
      {aiConsent.sheet}
      </LinearGradient>
    </Modal>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: 'transparent' },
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
  closeBtn: { padding: 4, minWidth: 60, alignItems: 'flex-end' },
  backBtn: { padding: 4, width: 60, alignItems: 'flex-start' },
  previewMinimalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  minimalIconBtn: { padding: 6 },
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
  dropZoneIcon: { marginBottom: 12 },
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
  sourceRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  sourceBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceBtnText: { color: '#d1d5db', fontSize: 14, fontWeight: '600' },
  errorText: { color: '#f87171', fontSize: 13, marginVertical: 8, textAlign: 'center' },
  analyzeBtn: {
    backgroundColor: '#0A84FF',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  analyzeBtnDisabled: { backgroundColor: '#374151' },
  analyzeBtnContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  analyzeBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  manualBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: '#16a34a',
    marginBottom: 12,
  },
  manualBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#374151',
    backgroundColor: '#1f2937',
    marginBottom: 20,
  },
  photoBtnText: { color: '#e5e7eb', fontSize: 16, fontWeight: '700' },
  emptyPreview: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  emptyPreviewText: { color: '#9ca3af', fontSize: 15, textAlign: 'center' },
})
