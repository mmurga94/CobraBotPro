import { Ionicons } from '@expo/vector-icons'
import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Animated,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useExpenseCategories } from '../hooks/useExpenseCategories'
import { useExpenseSuperCategories } from '../hooks/useExpenseSuperCategories'
import { useCreateCategory } from '../hooks/useCreateCategory'
import { usePaymentMethods } from '../hooks/usePaymentMethods'
import { EditableExpenseRow } from '../types'
import { ALL_IONICONS } from '../utils/allIonicons'
import { CategoryModal } from './CategoryModal'
import { ConfirmDialog, confirmStyles } from './ConfirmDialog'
import { ExpenseCardFields, cardStyles, currencySymbol, formatLongDate, withCategoryFirst } from './ExpenseCardFields'

type Props = {
  /** Cola a revisar. Cuando cambia la identidad del array, el mazo se reinicia. */
  rows: EditableExpenseRow[]
  localCurrency: string
  /**
   * Persiste el gasto de la card actual. Si devuelve una promesa se espera, y si falla se muestra el error y no se
   * avanza; si no devuelve nada, pasa a la siguiente al instante.
   */
  onSave: (row: EditableExpenseRow) => Promise<void> | void
  /** Se llama al descartar. Igual que `onSave`. */
  onDiscard?: (row: EditableExpenseRow) => Promise<void> | void
  /** Se llama cuando se procesó la última card. */
  onFinish: () => void
  /** Si se pasa, el mazo trae su propia barra superior: flecha atrás + título + progreso en una sola fila. */
  onBack?: () => void
  title?: string
  /**
   * Si se pasa, muestra "Me lo deben" entre Descartar y Guardar (en la revisión de los consumos del correo):
   * el gasto es de otra persona, o parte. `advance` pasa a la card siguiente cuando quedó resuelto.
   */
  onMarkAsDebt?: (row: EditableExpenseRow, advance: () => void) => void
  /**
   * Si se pasa, muestra "Saltar" (en la revisión de los consumos del correo): la card pasa al final de la cola sin
   * guardar ni descartar. Si era la última que quedaba, termina el mazo y el consumo queda pendiente.
   */
  onSkip?: (row: EditableExpenseRow) => void
  /** Si se pasa, las cards con `hasEmail` muestran "Ver correo" arriba, al lado de la fecha. */
  onViewEmail?: (row: EditableExpenseRow) => void
}

/**
 * Mazo de cards estilo Tinder para categorizar gastos uno a uno. Lo comparten la importación
 * por foto y la revisión de los consumos detectados en el correo del banco.
 */
export function ExpenseCardDeck({
  rows: initialRows,
  localCurrency,
  onSave,
  onDiscard,
  onFinish,
  onBack,
  title,
  onMarkAsDebt,
  onSkip,
  onViewEmail,
}: Props) {
  const { categories } = useExpenseCategories()
  const paymentMethods = usePaymentMethods()
  const { superCategories } = useExpenseSuperCategories()
  const { createCategory, isLoading: isCreatingCat } = useCreateCategory()

  const [rows, setRows] = useState<EditableExpenseRow[]>(initialRows)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateCat, setShowCreateCat] = useState(false)
  const [confirmNoCategoryVisible, setConfirmNoCategoryVisible] = useState(false)
  const [confirmDuplicateVisible, setConfirmDuplicateVisible] = useState(false)
  const [duplicateInfoVisible, setDuplicateInfoVisible] = useState(false)
  const [posibleDuplicateInfoVisible, setPosibleDuplicateInfoVisible] = useState(false)
  const [confirmPosibleDuplicateVisible, setConfirmPosibleDuplicateVisible] = useState(false)
  const [posibleDuplicateExpense, setPosibleDuplicateExpense] = useState<EditableExpenseRow | null>(null)

  // Mientras la card cambia no se acepta otro toque: caería en la card equivocada (un doble toque en Guardar también
  // guardaría la siguiente, sin revisarla).
  const isSwapping = useRef(false)
  const cardOpacity = useRef(new Animated.Value(1)).current
  const cardTranslateY = useRef(new Animated.Value(0)).current
  const keyboardOffset = useRef(new Animated.Value(0)).current
  const catScrollRef = useRef<ScrollView | null>(null)

  useEffect(() => {
    setRows(initialRows)
    setCurrentIndex(0)
    setError(null)
  }, [initialRows])

  // Terminó la cola
  useEffect(() => {
    if (rows.length > 0 && currentIndex >= rows.length) {
      onFinish()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, rows.length])

  // La categoría con la que llegó el gasto (p. ej. la del aviso del banco) va primera en la lista, para que se
  // note. Es la original: si el usuario elige otra, el orden no salta.
  const currentId = rows[currentIndex]?.id
  const arrivedCategoryId = initialRows.find(r => r.id === currentId)?.categoryId
  const orderedCategories = withCategoryFirst(categories, arrivedCategoryId)

  // Auto-scroll al chip de categoría seleccionada al cambiar de card
  useEffect(() => {
    const row = rows[currentIndex]
    if (!row?.categoryId || orderedCategories.length === 0) return
    const idx = orderedCategories.findIndex(c => String(c.id) === row.categoryId)
    if (idx < 0) return
    const half = Math.ceil(orderedCategories.length / 2)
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
      if (newId != null) setCategory(String(newId)) // auto-selecciona la categoría recién creada
    })
  }

  async function handleDiscardCurrent() {
    if (isProcessing || isSwapping.current) return
    const row = rows[currentIndex]
    if (!row) return

    await advanceAfter(onDiscard?.(row), 'No se pudo descartar este gasto. Intentá de nuevo.')
  }

  /** Pasa a la card siguiente; si hay algo que esperar, cuando termina bien. */
  async function advanceAfter(work: Promise<void> | void, errorMessage: string) {
    setError(null)
    if (!work) {
      animateCardSwap(() => setCurrentIndex(i => i + 1))
      return
    }

    setIsProcessing(true)
    try {
      await work
      setCurrentIndex(i => i + 1)
    } catch {
      setError(errorMessage)
    } finally {
      setIsProcessing(false)
    }
  }

  function handleMarkAsDebt() {
    if (isProcessing || isSwapping.current || !onMarkAsDebt) return
    const row = rows[currentIndex]
    if (!row) return
    Keyboard.dismiss()
    setError(null)
    const index = currentIndex
    // Avanza solo si sigue en esa card: un segundo aviso no se salta la siguiente.
    onMarkAsDebt(row, () => setCurrentIndex(i => (i === index ? i + 1 : i)))
  }

  function handleSkip() {
    if (isProcessing || isSwapping.current || !onSkip) return
    const row = rows[currentIndex]
    if (!row) return
    Keyboard.dismiss()
    setError(null)
    onSkip(row)

    if (rows.length - currentIndex <= 1) {
      setCurrentIndex(i => i + 1)
      return
    }

    const index = currentIndex
    animateCardSwap(() => setRows(prev => [...prev.slice(0, index), ...prev.slice(index + 1), prev[index]]))
  }

  /** La card actual se va y entra otra en su lugar. */
  function animateCardSwap(change: () => void) {
    isSwapping.current = true
    Animated.parallel([
      Animated.timing(cardOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(cardTranslateY, { toValue: 20, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      change()
      cardTranslateY.setValue(-20)
      Animated.parallel([
        Animated.timing(cardOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(cardTranslateY, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => { isSwapping.current = false })
    })
  }

  function handleReverseOrder() {
    if (isProcessing || isSwapping.current) return
    animateCardSwap(() => setRows(prev => {
      const processed = prev.slice(0, currentIndex)
      const remaining = prev.slice(currentIndex).reverse()
      return [...processed, ...remaining]
    }))
  }

  function handleSaveCurrent() {
    if (isProcessing || isSwapping.current) return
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
    if (!row || isSwapping.current) return
    await advanceAfter(onSave(row), 'No se pudo guardar este gasto. Intentá de nuevo.')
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
              {posibleDuplicateExpense?.description || '\u2014'}
            </Text>
            <View style={styles.compareMetaRow}>
              <View style={styles.compareMetaItem}>
                <Ionicons name="calendar-outline" size={11} color="#94a3b8" />
                <Text style={styles.compareMetaText}>
                  {posibleDuplicateExpense?.date ? formatLongDate(posibleDuplicateExpense.date) : '\u2014'}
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
              {posibleDuplicateExpense?.posibleDuplicateExpense?.description || '\u2014'}
            </Text>
            <View style={styles.compareMetaRow}>
              <View style={styles.compareMetaItem}>
                <Ionicons name="calendar-outline" size={11} color="#94a3b8" />
                <Text style={styles.compareMetaText}>
                  {posibleDuplicateExpense?.posibleDuplicateExpense?.date
                    ? formatLongDate(posibleDuplicateExpense.posibleDuplicateExpense.date.slice(0, 10))
                    : '\u2014'}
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

  if (!currentRow) return null

  return (
    <>
      <View style={[styles.tinderHeader, onBack && styles.tinderHeaderWithBack]}>
        {onBack && (
          <View style={styles.tinderHeaderLeft}>
            <TouchableOpacity onPress={onBack} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={22} color="#94a3b8" />
            </TouchableOpacity>
            {title && <Text style={styles.tinderHeaderTitle} numberOfLines={1}>{title}</Text>}
          </View>
        )}
        {/* Con una sola card no hay nada que reordenar */}
        {rows.length - currentIndex > 1 && (
          <TouchableOpacity
            style={styles.reorderBtn}
            onPress={handleReverseOrder}
            disabled={isProcessing}
            activeOpacity={0.7}
          >
            <Ionicons name="swap-vertical" size={18} color="#a78bfa" />
            <Text style={styles.reorderBtnText}>Orden</Text>
          </TouchableOpacity>
        )}
        <Text style={[styles.tinderHeaderProgress, !onBack && styles.tinderHeaderProgressEnd]}>
          {currentIndex + 1} de {rows.length}
        </Text>
      </View>
      <View style={styles.progressBarTrack}>
        <View style={[styles.progressBarFill, { width: `${progress}%` as any }]} />
      </View>

      {/* Stack de cards (asoman arriba como mazo de cartas) */}
      <Animated.View
        style={[
          styles.cardStackContainer,
          // Sin cards detrás no hace falta dejar lugar para que asomen
          rows.length - currentIndex <= 1 && styles.cardStackContainerSingle,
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
          {/* Scroll de respaldo: en pantallas bajas el contenido no se corta, se desplaza */}
          <ScrollView
            contentContainerStyle={styles.cardScrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <ExpenseCardFields
              value={{
                description: currentRow.description,
                amount: currentRow.amount,
                currency: currentRow.currency,
                date: currentRow.date,
                time: currentRow.time,
                categoryId: currentRow.categoryId,
                detail: currentRow.detail,
                paymentMethodId: currentRow.paymentMethodId,
              }}
              onChange={updateCurrentRow}
              onToggleCategory={setCategory}
              onCreateCategory={() => setShowCreateCat(true)}
              categories={orderedCategories}
              paymentMethods={paymentMethods}
              localCurrency={localCurrency}
              catScrollRef={catScrollRef}
              headerRight={
                <View style={styles.headerTags}>
                  {onViewEmail && currentRow.hasEmail && (
                    <TouchableOpacity
                      style={styles.viewEmailTag}
                      onPress={() => onViewEmail(currentRow)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="mail-outline" size={12} color="#c4b5fd" />
                      <Text style={styles.viewEmailTagText}>Ver correo</Text>
                    </TouchableOpacity>
                  )}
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
                </View>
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
          </ScrollView>
        </Animated.View>
      </Animated.View>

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
        {onSkip && (
          <View style={styles.actionItem}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.skipBtn, isProcessing && { opacity: 0.5 }]}
              onPress={handleSkip}
              disabled={isProcessing}
              activeOpacity={0.7}
              accessibilityLabel="Saltar: dejarlo pendiente"
            >
              <Ionicons name="play-skip-forward-outline" size={22} color="#cbd5e1" />
            </TouchableOpacity>
            <Text style={styles.actionLabel}>Saltar</Text>
          </View>
        )}
        {onMarkAsDebt && (
          <View style={styles.actionItem}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.debtBtn, isProcessing && { opacity: 0.5 }]}
              onPress={handleMarkAsDebt}
              disabled={isProcessing}
              activeOpacity={0.7}
              accessibilityLabel="Me lo deben"
            >
              <Ionicons name="people-outline" size={23} color="#a78bfa" />
            </TouchableOpacity>
            <Text style={styles.actionLabel}>Me lo deben</Text>
          </View>
        )}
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
    </>
  )
}

const styles = StyleSheet.create({
  tinderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  tinderHeaderWithBack: { paddingLeft: 10, paddingTop: 8 },
  tinderHeaderLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2 },
  backBtn: { padding: 6 },
  tinderHeaderTitle: { flexShrink: 1, color: '#e5e7eb', fontSize: 16, fontWeight: '700' },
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
  tinderHeaderProgressEnd: { marginLeft: 'auto' },
  cardScrollContent: { flexGrow: 1 },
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
  cardStackContainerSingle: { marginTop: 16 },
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
  headerTags: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  viewEmailTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#a78bfa1a',
    borderWidth: 1,
    borderColor: '#a78bfa66',
    borderRadius: 9,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  viewEmailTagText: { color: '#c4b5fd', fontSize: 11, fontWeight: '600' },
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
  errorText: { color: '#f87171', fontSize: 13, marginVertical: 8, textAlign: 'center' },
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
  debtBtn: { backgroundColor: '#a78bfa1f', borderColor: '#a78bfa' },
  skipBtn: { backgroundColor: '#94a3b81a', borderColor: '#64748b' },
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
