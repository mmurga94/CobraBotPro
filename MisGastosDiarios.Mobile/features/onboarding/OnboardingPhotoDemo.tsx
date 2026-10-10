import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useAiConsent } from '@/features/aiConsent/useAiConsent'
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'
import { expensesApi } from '@/features/expenses/api/expensesApi'
import { EditableExpenseRow } from '@/features/expenses/types'
import { ExpenseCardFields, cardStyles } from '@/features/expenses/components/ExpenseCardFields'
import { CategoryModal, PALETTE } from '@/features/expenses/components/CategoryModal'
import { resizeForUpload } from '@/features/expenses/components/ImportFromPhotoModal'
import { DEFAULT_CATEGORY_ICON } from '@/features/expenses/constants/categoryIcons'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { MockStatement, MOCK_GUIDED_CATEGORIES, MOCK_STATEMENT_ITEMS } from './MockStatement'
import { OnboardingExpense } from './onboardingStorage'

interface Props {
  currency: string
  onComplete: (expenses: OnboardingExpense[], categories: ExpenseCategory[]) => void
  onSkip: () => void
  // Modo demo guiada: usa una "foto" de movimientos predefinida (sin cámara ni API) con sus
  // categorías ya creadas y seleccionadas. NO persiste nada; el padre solo avanza en onComplete.
  guided?: boolean
}

const ANALYZING_MESSAGES = [
  'El cerdito está leyendo tu estado de cuenta…',
  'Separando cada gasto por ti…',
]

function makeRowId(): string {
  return Math.random().toString(36).slice(2)
}

function todayIso(): string {
  return toLocalIsoDate(new Date())
}

// Demo real de "importar gasto desde foto" para el onboarding (sin sesión).
// Usa el endpoint público de extracción y categorías LOCALES creadas por el usuario:
// nada se guarda en backend acá; al terminar, `onComplete` entrega los gastos
// categorizados + las categorías locales para que el onboarding los cachee.
// En modo guiada, las categorías predefinidas se siembran como categorías locales (ids
// negativos), igual que las que crea el usuario en handleCreateCategory.
const GUIDED_CATEGORIES: ExpenseCategory[] = MOCK_GUIDED_CATEGORIES.map((c, i) => ({
  id: -(i + 1),
  name: c.name,
  color: c.color,
  icon: c.icon,
}))

export function OnboardingPhotoDemo({ currency, onComplete, onSkip, guided = false }: Props) {
  const [step, setStep] = useState<'upload' | 'preview'>('upload')
  const [rows, setRows] = useState<EditableExpenseRow[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [accepted, setAccepted] = useState<OnboardingExpense[]>([])
  const [categories, setCategories] = useState<ExpenseCategory[]>(guided ? GUIDED_CATEGORIES : [])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [showCreateCat, setShowCreateCat] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const aiConsent = useAiConsent()
  const catScrollRef = useRef<ScrollView | null>(null)
  const nextLocalId = useRef(guided ? -(GUIDED_CATEGORIES.length + 1) : -1)

  // Demo guiada: simula el análisis de una foto predefinida (sin API ni ImagePicker) y arma
  // los gastos con su categoría ya seleccionada.
  function runGuidedAnalysis() {
    setIsAnalyzing(true)
    setError(null)
    setTimeout(() => {
      const newRows: EditableExpenseRow[] = MOCK_STATEMENT_ITEMS.map(item => ({
        id: makeRowId(),
        description: item.description,
        amount: String(item.amount),
        date: todayIso(),
        currency,
        categoryId: String(GUIDED_CATEGORIES[item.categoryIndex].id),
        selected: true,
        detail: '',
        tagIds: [],
      }))
      setRows(newRows)
      setCurrentIndex(0)
      setStep('preview')
      setIsAnalyzing(false)
    }, 1400)
  }

  // La foto la lee la IA: se pide el permiso antes de sacarla (sin cuenta todavía, queda en el teléfono).
  async function canUseAi(): Promise<boolean> {
    const allowed = await aiConsent.ensure()
    setError(allowed ? null : 'Sin tu permiso no podemos leer la foto. Puedes saltar este paso.')
    return allowed
  }

  async function pickFromCamera() {
    if (!(await canUseAi())) return
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Se necesita acceso a la cámara.')
      return
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 })
    if (!result.canceled) await analyze(result.assets[0].uri)
  }

  async function pickFromGallery() {
    if (!(await canUseAi())) return
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    })
    if (!result.canceled) await analyze(result.assets[0].uri)
  }

  async function analyze(uri: string) {
    setIsAnalyzing(true)
    setError(null)
    try {
      const resized = await resizeForUpload(uri)
      const formData = new FormData()
      formData.append('image', { uri: resized, name: 'photo.jpg', type: 'image/jpeg' } as any)
      const extracted = await expensesApi.extractFromImageDemo(formData, currency)
      const newRows: EditableExpenseRow[] = extracted.map(item => ({
        id: makeRowId(),
        description: item.description,
        amount: String(item.amount),
        date: item.date ? item.date.slice(0, 10) : todayIso(),
        currency: item.currency ?? currency,
        categoryId: '',
        selected: true,
        detail: '',
        tagIds: [],
      }))
      if (newRows.length === 0) {
        setError('No encontramos gastos en la foto. Prueba con otra.')
        return
      }
      setRows(newRows)
      setCurrentIndex(0)
      setStep('preview')
    } catch {
      setError('No pudimos analizar la foto. Inténtalo de nuevo.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  function updateCurrentRow(field: keyof EditableExpenseRow, value: string | boolean | number[]) {
    setRows(prev => prev.map((r, i) => (i === currentIndex ? { ...r, [field]: value } as EditableExpenseRow : r)))
  }

  function setCategory(catId: string) {
    setRows(prev => prev.map((r, i) => (i === currentIndex ? { ...r, categoryId: catId } : r)))
  }

  async function handleCreateCategory(name: string) {
    const used = new Set(categories.map(c => c.color.toLowerCase()))
    const color = PALETTE.find(c => !used.has(c.toLowerCase())) ?? PALETTE[categories.length % PALETTE.length]
    const newCat: ExpenseCategory = {
      id: nextLocalId.current--,
      name,
      color,
      icon: DEFAULT_CATEGORY_ICON,
    }
    setCategories(prev => [...prev, newCat])
    setShowCreateCat(false)
    setCategory(String(newCat.id)) // auto-selecciona la recién creada en el card actual
  }

  function toOnboardingExpense(row: EditableExpenseRow): OnboardingExpense {
    return {
      description: row.description.trim(),
      amount: parseFloat(row.amount) || 0,
      date: row.date,
      currency: row.currency,
      categoryLocalId: row.categoryId ? Number(row.categoryId) : null,
    }
  }

  function goNext(updatedAccepted: OnboardingExpense[]) {
    if (currentIndex + 1 >= rows.length) {
      onComplete(updatedAccepted, categories)
    } else {
      setAccepted(updatedAccepted)
      setCurrentIndex(currentIndex + 1)
    }
  }

  function handleSave() {
    const row = rows[currentIndex]
    if (!row) return
    goNext([...accepted, toOnboardingExpense(row)])
  }

  function handleDiscard() {
    goNext(accepted)
  }

  // ─── Paso: subir foto ───
  if (step === 'upload') {
    return (
      <View style={styles.container}>
        <View style={styles.uploadBody}>
          {!isAnalyzing && (
            <>
              {guided ? (
                <View style={styles.mockWrap}>
                  <MockStatement />
                </View>
              ) : (
                <Text style={styles.emoji}>🧾</Text>
              )}
              <Text style={styles.title}>{guided ? 'Mira cómo funciona' : 'Ahora va en serio. Prueba la magia.'}</Text>
              <Text style={styles.subtitle}>
                {guided
                  ? 'Esta es una foto de ejemplo de tus movimientos. Toca Analizar y el cerdito saca tus gastos solo.'
                  : 'Sube una foto de tus últimos movimientos o de un ticket y mira cómo Cerdito los ordena solo.'}
              </Text>

              {error && <Text style={styles.errorText}>{error}</Text>}
            </>
          )}

          {isAnalyzing ? (
            <View style={styles.analyzing}>
              <ActivityIndicator color="#4ade80" size="large" />
              <Text style={styles.analyzingText}>{ANALYZING_MESSAGES[0]}</Text>
              <Text style={styles.analyzingSubText}>{ANALYZING_MESSAGES[1]}</Text>
              <View style={styles.testimonial}>
                <Text style={styles.testimonialStars}>⭐⭐⭐⭐⭐</Text>
                <Text style={styles.testimonialQuote}>"Por fin sé en qué se me iba el sueldo."</Text>
                <Text style={styles.testimonialAuthor}>— María G.</Text>
              </View>
            </View>
          ) : guided ? (
            <TouchableOpacity style={styles.sourceBtn} onPress={runGuidedAnalysis} activeOpacity={0.85}>
              <Ionicons name="sparkles" size={22} color="#fff" />
              <Text style={styles.sourceBtnText}>Analizar ejemplo</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.sourceRow}>
              <TouchableOpacity style={styles.sourceBtn} onPress={pickFromCamera} activeOpacity={0.85}>
                <Ionicons name="camera" size={22} color="#fff" />
                <Text style={styles.sourceBtnText}>Cámara</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sourceBtn} onPress={pickFromGallery} activeOpacity={0.85}>
                <Ionicons name="images" size={22} color="#fff" />
                <Text style={styles.sourceBtnText}>Galería</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <TouchableOpacity style={styles.skipBtn} onPress={onSkip} disabled={isAnalyzing}>
          <Text style={styles.skipText}>Saltar por ahora</Text>
        </TouchableOpacity>

        {aiConsent.sheet}
      </View>
    )
  }

  // ─── Paso: categorizar ───
  const currentRow = rows[currentIndex]
  if (!currentRow) return null
  const progress = ((currentIndex + 1) / rows.length) * 100

  return (
    <View style={styles.container}>
      <View style={styles.previewHeader}>
        <Text style={styles.previewTitle}>Categoriza tu gasto</Text>
        <Text style={styles.previewProgress}>{currentIndex + 1} de {rows.length}</Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress}%` as any }]} />
      </View>

      <View style={[cardStyles.cardCurrent, cardStyles.cardFill, styles.card]}>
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
          localCurrency={currency}
          catScrollRef={catScrollRef}
        />
      </View>

      {guided && (
        <View style={styles.hintWrap}>
          <View style={styles.hintBubble}>
            <Text style={styles.hintText}>Ya tiene su categoría. Toca Guardar para añadirlo</Text>
          </View>
          <Ionicons name="caret-down" size={18} color="#10b981" style={styles.hintArrow} />
        </View>
      )}

      <View style={styles.actions}>
        <View style={styles.actionItem}>
          <TouchableOpacity style={[styles.actionBtn, styles.discardBtn]} onPress={handleDiscard} activeOpacity={0.7}>
            <Ionicons name="close" size={26} color="#ef4444" />
          </TouchableOpacity>
          <Text style={styles.actionLabel}>Descartar</Text>
        </View>
        <View style={styles.actionItem}>
          <TouchableOpacity style={[styles.actionBtn, styles.saveBtn]} onPress={handleSave} activeOpacity={0.7}>
            <Ionicons name="checkmark" size={26} color="#10b981" />
          </TouchableOpacity>
          <Text style={styles.actionLabel}>Guardar</Text>
        </View>
      </View>

      <CategoryModal
        visible={showCreateCat}
        superCategories={[]}
        onClose={() => setShowCreateCat(false)}
        onSave={(name) => handleCreateCategory(name.trim())}
        isLoading={false}
        takenColors={new Set(categories.map(c => c.color.toLowerCase()))}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827' },

  // Upload
  uploadBody: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  emoji: { fontSize: 56, marginBottom: 16 },
  mockWrap: { width: '100%', alignItems: 'center', marginBottom: 28 },
  title: { color: '#f9fafb', fontSize: 26, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  subtitle: { color: '#9ca3af', fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  sourceRow: { flexDirection: 'row', gap: 12 },
  sourceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#16a34a',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 22,
  },
  sourceBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  analyzing: { alignItems: 'center', gap: 12 },
  analyzingText: { color: '#86efac', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  analyzingSubText: { color: '#6b7280', fontSize: 14, textAlign: 'center', marginTop: -4 },
  testimonial: {
    marginTop: 20,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#1f2937',
    borderRadius: 14,
  },
  testimonialStars: { fontSize: 14, letterSpacing: 2 },
  testimonialQuote: { color: '#e5e7eb', fontSize: 15, fontStyle: 'italic', textAlign: 'center', lineHeight: 21 },
  testimonialAuthor: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  errorText: { color: '#f87171', fontSize: 13, textAlign: 'center', marginBottom: 16 },
  skipBtn: { alignItems: 'center', paddingVertical: 18 },
  skipText: { color: '#6b7280', fontSize: 14 },

  // Preview
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 8,
  },
  previewTitle: { color: '#f9fafb', fontSize: 18, fontWeight: '700' },
  previewProgress: { color: '#6b7280', fontSize: 13 },
  progressTrack: { marginHorizontal: 24, height: 4, backgroundColor: '#1f2937', borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#4ade80', borderRadius: 2 },
  card: { marginHorizontal: 20, marginTop: 16, marginBottom: 4, flex: 1 },

  hintWrap: { alignItems: 'flex-end', paddingRight: 56, marginBottom: -4 },
  hintBubble: {
    backgroundColor: '#10b98122',
    borderWidth: 1,
    borderColor: '#10b981',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    maxWidth: 240,
  },
  hintText: { color: '#86efac', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  hintArrow: { alignSelf: 'flex-end', marginRight: 18, marginTop: -2 },

  actions: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 32, paddingVertical: 14 },
  actionItem: { alignItems: 'center', gap: 4 },
  actionBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  discardBtn: { backgroundColor: '#ef444422', borderColor: '#ef4444' },
  saveBtn: { backgroundColor: '#10b98122', borderColor: '#10b981' },
  actionLabel: { color: '#94a3b8', fontSize: 11, fontWeight: '600' },
})
