import { Ionicons } from '@expo/vector-icons'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { useEffect, useMemo, useRef, useState } from 'react'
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
import { money } from '@/features/analysis/utils/format'
import { ConfirmDialog } from '@/features/expenses/components/ConfirmDialog'
import { cardStyles, currencySymbol, formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { debtsApi } from '../api/debtsApi'
import { notifyDebtsChanged } from '../debtsStore'
import { useDebtors, useSplitTemplates } from '../hooks/useDebtsData'
import { Debtor, SaveSplitTemplateDto, SplitTemplate } from '../types'
import {
  applySplitTemplate,
  errorMessage,
  inDays,
  joinNames,
  parseAmount,
  sameText,
  splitEvenly,
  toCents,
} from '../utils'
import { formStyles } from './formStyles'

/** El consumo del correo tal como quedó en su card (el usuario pudo cambiarle el monto o la moneda). */
export type DebtConsumption = {
  /** Identifica el consumo: el formulario se reinicia al abrirlo con otro. */
  id: string
  description: string
  /** NaN si el monto de la card no es un número. */
  amount: number
  currency: string
  /** Si queda tu parte, se guarda como gasto con la categoría de la card: sin categoría, se avisa. */
  hasCategory: boolean
}

/** Lo de una persona en el reparto; `saved`: su deuda ya está anotada. */
export type SplitPlanPart = { debtorId: number; debtorName: string; amount: number; saved: boolean }

/**
 * El reparto decidido. Se guarda a medida que se anotan las deudas: si algo falla, el reintento sigue desde ahí
 * y no las duplica (también si se cierra el modal y se vuelve a abrir).
 */
export type DebtSplitPlan = {
  description: string
  dueDate: string | null
  /** Tu parte: queda como tu gasto (0: el consumo se descarta). En moneda local. */
  mine: number
  parts: SplitPlanPart[]
}

interface Props {
  visible: boolean
  onClose: () => void
  consumption: DebtConsumption
  localCurrency: string
  /** El reparto de este consumo de un intento anterior que no terminó. */
  plan?: DebtSplitPlan
  /** Cada paso guardado (deudas anotadas): para que un reintento no las repita. */
  onProgress: (plan: DebtSplitPlan) => void
  /** Saca el consumo de la lista: tu parte la guarda como gasto y, si no pones nada, lo descarta. */
  onResolve: (plan: DebtSplitPlan) => Promise<void>
  /** Todo listo: se pasa al consumo siguiente. */
  onDone: () => void
}

/** Una persona del reparto: un deudor de la lista o uno nuevo (se crea al anotar). */
type PersonRow = {
  key: string
  debtorId: number | null
  name: string
  amount: string
}

// Los largos máximos de la base: más largos, el backend falla.
const NAME_MAX = 55
const DESCRIPTION_MAX = 60

function centsToInput(cents: number): string {
  return cents > 0 ? String(cents / 100) : ''
}

/** Vacío es 0 (todavía no puso nada); NaN si escribió algo que no es un número. */
function inputCents(value: string): number {
  if (value.trim() === '') return 0
  const parsed = parseAmount(value)
  return Number.isFinite(parsed) ? toCents(parsed) : NaN
}

let rowKey = 0
const newKey = () => `row-${++rowKey}`

/**
 * "Me lo deben" de un consumo del correo: lo pagó el usuario, pero todo o parte se lo deben una o varias personas
 * (p. ej. el seguro de la mamá entre hermanos). Se reparte el consumo: tu parte queda como tu gasto y la de cada
 * uno como una deuda en "Me deben". Mientras se reparte se ve cuánto queda por repartir, y el reparto se puede
 * guardar como plantilla para el mes siguiente (si llega el mismo consumo, se propone sola).
 */
export function ConsumptionDebtModal({
  visible,
  onClose,
  consumption,
  localCurrency,
  plan: initialPlan,
  onProgress,
  onResolve,
  onDone,
}: Props) {
  const debtors = useDebtors()
  const templates = useSplitTemplates()

  const [mine, setMine] = useState('')
  const [rows, setRows] = useState<PersonRow[]>([])
  // Los que se crearon en un intento que falló después: quedan en la lista aunque todavía no la traiga.
  const [createdDebtors, setCreatedDebtors] = useState<Debtor[]>([])
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState<string | null>(null)
  const [pickerVisible, setPickerVisible] = useState(false)
  const [applied, setApplied] = useState<{ template: SplitTemplate; scaled: boolean; auto: boolean } | null>(null)
  const [saveAsTemplate, setSaveAsTemplate] = useState(false)
  const [templateName, setTemplateName] = useState('')
  // La plantilla ya se guardó en un intento que falló después: no se vuelve a crear.
  const templateDone = useRef(false)
  const [templateToDelete, setTemplateToDelete] = useState<SplitTemplate | null>(null)
  const [plan, setPlan] = useState<DebtSplitPlan | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Si el usuario ya tocó algo, no se le aplica sola la plantilla que llega tarde.
  const touched = useRef(false)

  // Las deudas van en la moneda del usuario: un consumo en otra moneda no se puede repartir con su monto.
  const totalCents = consumption.currency === localCurrency && consumption.amount > 0
    ? toCents(consumption.amount)
    : null

  useEffect(() => {
    if (!visible) return
    setMine('')
    setRows([])
    setCreatedDebtors([])
    setDescription(consumption.description.trim().slice(0, DESCRIPTION_MAX))
    setDueDate(null)
    setPickerVisible(false)
    setApplied(null)
    setSaveAsTemplate(false)
    setTemplateName('')
    templateDone.current = false
    setTemplateToDelete(null)
    setPlan(initialPlan ?? null)
    setError(null)
    touched.current = false
    // Solo al abrir: mientras está abierto, la card de atrás no cambia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, consumption.id])

  const debtorOptions = useMemo(() => {
    const list = [...debtors.data]
    for (const created of createdDebtors) if (!list.some(d => d.id === created.id)) list.push(created)
    return list.sort((a, b) => a.name.localeCompare(b.name, 'es'))
  }, [debtors.data, createdDebtors])

  // La plantilla guardada para este consumo (misma descripción) se propone sola al abrir.
  const suggested = templates.data.find(t => sameText(t.consumptionDescription, consumption.description))
  useEffect(() => {
    if (!visible || !suggested || touched.current || applied || plan) return
    applyTemplate(suggested, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, consumption.id, suggested?.id, plan, applied])

  function touch() {
    touched.current = true
  }

  // --- Los números del reparto (en centavos) ---
  const mineCents = totalCents == null ? 0 : inputCents(mine)
  const rowCents = rows.map(row => inputCents(row.amount))
  const owedCents = rowCents.reduce((sum, c) => sum + (Number.isFinite(c) ? c : 0), 0)
  const assignedCents = (Number.isFinite(mineCents) ? mineCents : 0) + owedCents
  const leftCents = totalCents == null ? 0 : totalCents - assignedCents

  // --- Validación ---
  const lowerNames = debtorOptions.map(d => d.name.trim().toLowerCase())
  const rowErrors = rows.map((row, i) => {
    const name = row.name.trim()
    if (row.debtorId == null) {
      if (!name) return 'Escribe su nombre.'
      if (lowerNames.includes(name.toLowerCase())) return 'Ya tienes a alguien con ese nombre: elígelo arriba.'
      if (rows.some((other, j) => j < i && other.name.trim().toLowerCase() === name.toLowerCase())) {
        return 'Ese nombre ya está en el reparto.'
      }
    }
    const cents = rowCents[i]
    if (!Number.isFinite(cents) || cents <= 0) return row.amount.trim() ? 'Pon un monto mayor que 0.' : null
    return null
  })
  const rowsValid = rows.length > 0 && rows.every((_, i) => !rowErrors[i] && rowCents[i] > 0)
  const mineValid = Number.isFinite(mineCents) && mineCents >= 0
  const balanced = totalCents == null || leftCents === 0
  const templateNameValid = !saveAsTemplate || templateName.trim().length > 0
  const canSave = rowsValid && mineValid && balanced && description.trim().length > 0 && templateNameValid && !isSaving

  const symbol = currencySymbol(localCurrency)
  const consumptionAmount = consumption.amount > 0 ? money(consumption.amount, consumption.currency) : null

  // --- Acciones del formulario ---
  function toggleDebtor(debtor: Debtor) {
    touch()
    if (rows.some(r => r.debtorId === debtor.id)) {
      setRows(prev => prev.filter(r => r.debtorId !== debtor.id))
      return
    }
    // Arranca con lo que queda por repartir: así se va repartiendo de a uno.
    setRows(prev => [...prev, { key: newKey(), debtorId: debtor.id, name: debtor.name, amount: centsToInput(Math.max(leftCents, 0)) }])
  }

  function addNewPerson() {
    touch()
    setRows(prev => [...prev, { key: newKey(), debtorId: null, name: '', amount: centsToInput(Math.max(leftCents, 0)) }])
  }

  function updateRow(key: string, change: Partial<PersonRow>) {
    touch()
    setRows(prev => prev.map(r => (r.key === key ? { ...r, ...change } : r)))
  }

  function removeRow(key: string) {
    touch()
    setRows(prev => prev.filter(r => r.key !== key))
  }

  /** Lo que queda por repartir, en partes iguales entre las personas (se suma a lo que ya tienen). */
  function spreadLeft() {
    touch()
    const shares = splitEvenly(leftCents, rows.length)
    setRows(prev => prev.map((r, i) => {
      const current = inputCents(r.amount)
      return { ...r, amount: centsToInput((Number.isFinite(current) ? current : 0) + shares[i]) }
    }))
  }

  /** Todo el consumo en partes iguales entre tú y las personas. */
  function splitAllEvenly() {
    if (totalCents == null) return
    touch()
    const [mineShare, ...shares] = splitEvenly(totalCents, rows.length + 1)
    setMine(centsToInput(mineShare))
    setRows(prev => prev.map((r, i) => ({ ...r, amount: centsToInput(shares[i]) })))
  }

  function applyTemplate(template: SplitTemplate, auto = false) {
    if (!auto) touch()
    const result = applySplitTemplate(template, totalCents)
    const names = new Map(template.parts.map(p => [p.debtorId, p.debtorName]))
    setMine(totalCents == null ? '' : centsToInput(result.mineCents))
    setRows(result.parts.map(p => ({
      key: newKey(),
      debtorId: p.debtorId,
      name: debtorOptions.find(d => d.id === p.debtorId)?.name ?? names.get(p.debtorId) ?? '',
      amount: centsToInput(p.cents),
    })))
    setDescription(template.name.slice(0, DESCRIPTION_MAX))
    setTemplateName(template.name)
    setSaveAsTemplate(false)
    setApplied({ template, scaled: result.scaled, auto })
  }

  async function deleteTemplate(template: SplitTemplate) {
    setTemplateToDelete(null)
    try {
      await debtsApi.deleteSplitTemplate(template.id)
      if (applied?.template.id === template.id) setApplied(null)
      void templates.refetch()
    } catch (e) {
      setError(errorMessage(e, 'No se pudo eliminar la plantilla. Intenta de nuevo.'))
    }
  }

  // --- Guardar ---

  /** Anota las deudas que faltan del reparto y saca el consumo de la lista. */
  async function finish(start: DebtSplitPlan) {
    let current = start
    try {
      for (let i = 0; i < current.parts.length; i++) {
        const part = current.parts[i]
        if (part.saved) continue
        await debtsApi.createDebt(part.debtorId, {
          description: current.description,
          amount: part.amount,
          dueDate: current.dueDate,
        })
        current = { ...current, parts: current.parts.map((p, j) => (j === i ? { ...p, saved: true } : p)) }
        onProgress(current)
      }
      notifyDebtsChanged()
      await onResolve(current)
      onDone()
    } catch (e) {
      if (current.parts.some(p => p.saved)) notifyDebtsChanged()
      setPlan(current)
      const allSaved = current.parts.every(p => p.saved)
      setError(allSaved
        ? errorMessage(e, 'No se pudo sacar el consumo de tu lista. Intenta de nuevo.')
        : errorMessage(e, 'No se pudieron anotar todas las deudas. Intenta de nuevo.'))
    }
  }

  async function handleSave() {
    if (!canSave) return
    setIsSaving(true)
    setError(null)
    try {
      // 1. Las personas nuevas. POST /debtors no devuelve el id: se busca por el nombre, que es único por usuario.
      const resolved: { debtorId: number; debtorName: string; amount: number }[] = []
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]
        const name = row.name.trim()
        let debtorId = row.debtorId
        if (debtorId == null) {
          await debtsApi.createDebtor({ name, phone: null })
          notifyDebtsChanged()
          const created = (await debtsApi.getDebtors()).find(d => d.name === name)
          if (!created) throw new Error('')
          debtorId = created.id
          setCreatedDebtors(prev => [...prev, created])
          // La fila queda con su id: un reintento no lo vuelve a crear.
          setRows(prev => prev.map(r => (r.key === row.key ? { ...r, debtorId: created.id, name: created.name } : r)))
        }
        resolved.push({ debtorId, debtorName: name, amount: rowCents[i] / 100 })
      }

      // 2. La plantilla, si la pidió (antes de las deudas: si falla, todavía no se anotó nada).
      if (saveAsTemplate && totalCents != null && !templateDone.current) {
        const dto: SaveSplitTemplateDto = {
          name: templateName.trim().slice(0, DESCRIPTION_MAX),
          consumptionDescription: consumption.description.trim() || null,
          myAmount: mineCents / 100,
          parts: resolved.map(p => ({ debtorId: p.debtorId, amount: p.amount })),
        }
        try {
          if (applied) await debtsApi.updateSplitTemplate(applied.template.id, dto)
          else await debtsApi.createSplitTemplate(dto)
        } catch (e) {
          setError(errorMessage(e, 'No se pudo guardar la plantilla. Desmárcala para anotar las deudas igual.'))
          return
        }
        templateDone.current = true
      }

      // 3. Las deudas y después el consumo.
      const start: DebtSplitPlan = {
        description: description.trim(),
        dueDate,
        mine: totalCents == null ? 0 : mineCents / 100,
        parts: resolved.map(p => ({ ...p, saved: false })),
      }
      onProgress(start)
      await finish(start)
    } catch (e) {
      setError(errorMessage(e, 'No se pudo anotar la deuda. Intenta de nuevo.'))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleRetry() {
    if (!plan || isSaving) return
    setIsSaving(true)
    setError(null)
    await finish(plan)
    setIsSaving(false)
  }

  // --- Textos ---
  const people = rows.map(r => r.name.trim()).filter(Boolean)
  const outcome = totalCents == null
    ? 'El consumo no se guarda como tu gasto.'
    : mineCents > 0
      ? `${money(mineCents / 100, localCurrency)} queda como tu gasto${consumption.hasCategory ? '' : ' (sin categoría)'} y ${money(owedCents / 100, localCurrency)} te ${rows.length === 1 ? 'debe' : 'deben'} ${people.length === rows.length ? joinNames(people) : rows.length === 1 ? 'esa persona' : 'ellos'}.`
      : `No se guarda como tu gasto: te lo ${rows.length === 1 ? 'debe' : 'deben'} todo${people.length === rows.length ? ` ${joinNames(people)}` : ''}.`
  const submitLabel = rows.length > 1 ? `Anotar ${rows.length} deudas` : 'Anotar deuda'

  const progress = totalCents ? Math.min(Math.max(assignedCents / totalCents, 0), 1) : 0
  const balanceTone = leftCents > 0 ? 'left' : leftCents < 0 ? 'over' : 'done'

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={formStyles.safeArea}>
        <KeyboardAvoidingView style={formStyles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={formStyles.header}>
            <View style={formStyles.headerTexts}>
              <Text style={formStyles.title}>Me lo deben</Text>
              <Text style={formStyles.subtitle} numberOfLines={1}>
                {consumptionAmount ? `${consumption.description} · ${consumptionAmount}` : consumption.description}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={formStyles.closeBtn}>
              <Text style={formStyles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={formStyles.flex}
            contentContainerStyle={formStyles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {plan ? (
              <>
                <View style={styles.savedCard}>
                  <Ionicons name="alert-circle-outline" size={30} color="#fbbf24" />
                  <Text style={styles.savedTitle}>Falta terminar el reparto</Text>
                  {plan.parts.map(part => (
                    <View key={part.debtorId} style={styles.planRow}>
                      <Ionicons
                        name={part.saved ? 'checkmark-circle' : 'ellipse-outline'}
                        size={16}
                        color={part.saved ? '#4ade80' : '#9ca3af'}
                      />
                      <Text style={styles.planText}>
                        {part.debtorName} te debe {money(part.amount, localCurrency)}
                        {part.saved ? ' · anotada' : ' · falta anotarla'}
                      </Text>
                    </View>
                  ))}
                  <View style={styles.planRow}>
                    <Ionicons name="ellipse-outline" size={16} color="#9ca3af" />
                    <Text style={styles.planText}>
                      {plan.mine > 0
                        ? `Guardar tu parte, ${money(plan.mine, localCurrency)}, como tu gasto`
                        : 'Sacar el consumo de tu lista'}
                    </Text>
                  </View>
                </View>
                {error && <Text style={formStyles.errorText}>{error}</Text>}
                <TouchableOpacity
                  style={[formStyles.submitBtn, isSaving && formStyles.submitBtnDisabled]}
                  onPress={handleRetry}
                  disabled={isSaving}
                >
                  {isSaving
                    ? <ActivityIndicator color="#ffffff" />
                    : <Text style={formStyles.submitBtnText}>Reintentar</Text>}
                </TouchableOpacity>
              </>
            ) : (
              <>
                {/* Plantillas: un toque reparte como la última vez. */}
                {templates.data.length > 0 && (
                  <View style={styles.templates}>
                    <Text style={styles.sectionLabel}>Plantillas</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.templateChips}>
                      {templates.data.map(template => {
                        const active = applied?.template.id === template.id
                        return (
                          <TouchableOpacity
                            key={template.id}
                            style={[styles.chip, active && styles.chipActive]}
                            onPress={() => applyTemplate(template)}
                            onLongPress={() => setTemplateToDelete(template)}
                            activeOpacity={0.75}
                          >
                            <Ionicons name="git-branch-outline" size={13} color={active ? '#c4b5fd' : '#9ca3af'} />
                            <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
                              {template.name}
                            </Text>
                          </TouchableOpacity>
                        )
                      })}
                    </ScrollView>
                    {applied?.auto && (
                      <Text style={styles.templateNote}>
                        Usamos «{applied.template.name}»: la guardaste para este consumo.
                      </Text>
                    )}
                    {applied?.scaled && totalCents != null && (
                      <Text style={styles.templateNote}>
                        La plantilla es de{' '}
                        {money(applied.template.myAmount + applied.template.parts.reduce((s, p) => s + p.amount, 0), localCurrency)}
                        {' '}y el consumo de {money(totalCents / 100, localCurrency)}: se repartió en la misma proporción.
                      </Text>
                    )}
                    <Text style={styles.templateHint}>Mantén presionada una plantilla para eliminarla.</Text>
                  </View>
                )}

                <View style={[cardStyles.cardCurrent, styles.card]}>
                  <View style={cardStyles.cardContent}>
                    {totalCents == null ? (
                      consumptionAmount && (
                        <Text style={styles.currencyNote}>
                          El consumo fue de {consumptionAmount}: anota cuánto te debe cada uno en {symbol}. No se guarda
                          como tu gasto.
                        </Text>
                      )
                    ) : (
                      <>
                        <Text style={cardStyles.cardLabel}>Tu parte (queda como tu gasto)</Text>
                        <View style={cardStyles.amountRow}>
                          <Text style={cardStyles.amountSymbol}>{symbol}</Text>
                          <TextInput
                            style={[cardStyles.cardLargeInput, cardStyles.amountInput, cardStyles.amountInputField]}
                            value={mine}
                            onChangeText={value => { touch(); setMine(value) }}
                            keyboardType="decimal-pad"
                            placeholder="0.00"
                            placeholderTextColor="#6b728055"
                          />
                          <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
                        </View>
                        {!mineValid && <Text style={formStyles.fieldError}>Pon un monto válido (o déjalo vacío).</Text>}

                        {/* Cuánto falta repartir: se ve apenas se escribe un monto. */}
                        <View style={styles.balance}>
                          <View style={styles.track}>
                            <View
                              style={[
                                styles.fill,
                                { width: `${progress * 100}%` },
                                balanceTone === 'done' ? styles.fillDone : balanceTone === 'over' ? styles.fillOver : styles.fillLeft,
                              ]}
                            />
                          </View>
                          <View style={styles.balanceRow}>
                            <Text
                              style={[
                                styles.balanceText,
                                balanceTone === 'done' ? styles.done : balanceTone === 'over' ? styles.over : styles.left,
                              ]}
                            >
                              {balanceTone === 'done'
                                ? '✓ Todo repartido'
                                : balanceTone === 'over'
                                  ? `Te pasaste por ${money(-leftCents / 100, localCurrency)}`
                                  : `Quedan ${money(leftCents / 100, localCurrency)} por repartir`}
                            </Text>
                            <Text style={styles.balanceTotal}>de {money(totalCents / 100, localCurrency)}</Text>
                          </View>
                        </View>
                      </>
                    )}

                    <View style={[styles.peopleHeader, totalCents != null && styles.labelSpacing]}>
                      <Text style={cardStyles.cardLabel}>¿Quiénes te deben?</Text>
                      {totalCents != null && rows.length > 0 && (
                        <TouchableOpacity onPress={splitAllEvenly} hitSlop={{ top: 8, bottom: 8 }}>
                          <Text style={styles.linkText}>Partes iguales ({rows.length + 1})</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    {debtors.isLoading && debtorOptions.length === 0 ? (
                      <ActivityIndicator color="#a78bfa" style={styles.debtorsLoading} />
                    ) : (
                      <View style={styles.chips}>
                        {debtorOptions.map(debtor => {
                          const active = rows.some(r => r.debtorId === debtor.id)
                          return (
                            <TouchableOpacity
                              key={debtor.id}
                              style={[styles.chip, active && styles.chipActive]}
                              onPress={() => toggleDebtor(debtor)}
                              activeOpacity={0.75}
                            >
                              {active && <Ionicons name="checkmark" size={13} color="#c4b5fd" />}
                              <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
                                {debtor.name}
                              </Text>
                            </TouchableOpacity>
                          )
                        })}
                        <TouchableOpacity style={[styles.chip, styles.newChip]} onPress={addNewPerson} activeOpacity={0.75}>
                          <Ionicons name="add" size={14} color="#c4b5fd" />
                          <Text style={[styles.chipText, styles.chipTextActive]}>Nuevo</Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    {rows.map((row, i) => (
                      <View key={row.key} style={styles.personBlock}>
                        <View style={styles.personRow}>
                          {row.debtorId == null ? (
                            <TextInput
                              style={[styles.personInput, styles.personName]}
                              value={row.name}
                              onChangeText={name => updateRow(row.key, { name })}
                              placeholder="Su nombre"
                              placeholderTextColor="#6b7280"
                              maxLength={NAME_MAX}
                              autoCapitalize="words"
                              autoFocus
                            />
                          ) : (
                            <Text style={styles.personLabel} numberOfLines={1}>{row.name}</Text>
                          )}
                          <View style={styles.personAmount}>
                            <Text style={styles.personSymbol}>{symbol}</Text>
                            <TextInput
                              style={[styles.personInput, styles.personAmountInput]}
                              value={row.amount}
                              onChangeText={amount => updateRow(row.key, { amount })}
                              keyboardType="decimal-pad"
                              placeholder="0.00"
                              placeholderTextColor="#6b728088"
                            />
                          </View>
                          <TouchableOpacity
                            onPress={() => removeRow(row.key)}
                            style={styles.removeBtn}
                            accessibilityLabel={`Quitar a ${row.name || 'esta persona'}`}
                          >
                            <Ionicons name="close" size={16} color="#9ca3af" />
                          </TouchableOpacity>
                        </View>
                        {rowErrors[i] && <Text style={formStyles.fieldError}>{rowErrors[i]}</Text>}
                      </View>
                    ))}

                    {totalCents != null && rows.length > 0 && leftCents > 0 && (
                      <TouchableOpacity style={styles.spreadBtn} onPress={spreadLeft} activeOpacity={0.75}>
                        <Ionicons name="git-merge-outline" size={14} color="#c4b5fd" />
                        <Text style={styles.spreadBtnText}>
                          {rows.length === 1
                            ? `Darle los ${money(leftCents / 100, localCurrency)} que quedan a ${rows[0].name.trim() || 'esa persona'}`
                            : `Repartir los ${money(leftCents / 100, localCurrency)} que quedan entre ellos`}
                        </Text>
                      </TouchableOpacity>
                    )}

                    <Text style={[cardStyles.cardLabel, styles.labelSpacing]}>¿Por qué te deben?</Text>
                    <TextInput
                      style={cardStyles.detailInput}
                      value={description}
                      onChangeText={value => { touch(); setDescription(value) }}
                      placeholder="Ej. Seguro de mamá"
                      placeholderTextColor="#6b7280"
                      maxLength={DESCRIPTION_MAX}
                    />

                    <Text style={[cardStyles.cardLabel, styles.labelSpacing]}>¿Cuándo te pagan? (opcional)</Text>
                    {dueDate ? (
                      <View style={formStyles.dateRow}>
                        <TouchableOpacity onPress={() => setPickerVisible(true)} style={cardStyles.dateChip}>
                          <Ionicons name="calendar-outline" size={11} color="#6E727D" />
                          <Text style={cardStyles.dateChipText}>{formatLongDate(dueDate)}</Text>
                          <Ionicons name="chevron-down" size={10} color="#6E727D" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => { setDueDate(null); setPickerVisible(false) }}
                          style={formStyles.clearDateBtn}
                        >
                          <Text style={formStyles.clearDateText}>Quitar</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        onPress={() => { setDueDate(inDays(7)); setPickerVisible(true) }}
                        style={[cardStyles.dateChip, formStyles.addDateChip]}
                      >
                        <Ionicons name="calendar-outline" size={11} color="#6E727D" />
                        <Text style={cardStyles.dateChipText}>Agregar fecha</Text>
                      </TouchableOpacity>
                    )}
                    {pickerVisible && dueDate && (
                      <DateTimePicker
                        value={new Date(dueDate + 'T00:00:00')}
                        mode="date"
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        themeVariant="dark"
                        textColor="#ffffff"
                        onChange={(_: DateTimePickerEvent, picked?: Date) => {
                          if (Platform.OS === 'android') setPickerVisible(false)
                          if (picked) setDueDate(toLocalIsoDate(picked))
                        }}
                      />
                    )}
                    {pickerVisible && Platform.OS === 'ios' && (
                      <TouchableOpacity onPress={() => setPickerVisible(false)} style={cardStyles.dateConfirmBtn}>
                        <Text style={cardStyles.dateConfirmText}>Listo</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* Guardar el reparto para el próximo mes (con montos en moneda local). */}
                {totalCents != null && rows.length > 0 && (
                  <View style={styles.templateSave}>
                    <View style={styles.templateSaveRow}>
                      <Text style={styles.templateSaveText}>
                        {applied ? `Actualizar la plantilla «${applied.template.name}»` : 'Guardar este reparto como plantilla'}
                      </Text>
                      <Switch
                        value={saveAsTemplate}
                        onValueChange={value => {
                          setSaveAsTemplate(value)
                          if (value && !templateName.trim()) setTemplateName(description.trim())
                        }}
                        trackColor={{ false: '#374151', true: '#a78bfa88' }}
                        thumbColor={saveAsTemplate ? '#c4b5fd' : '#9ca3af'}
                      />
                    </View>
                    {saveAsTemplate && (
                      <>
                        <TextInput
                          style={[cardStyles.detailInput, styles.templateNameInput]}
                          value={templateName}
                          onChangeText={setTemplateName}
                          placeholder="Nombre, ej. Seguro de mamá"
                          placeholderTextColor="#6b7280"
                          maxLength={DESCRIPTION_MAX}
                        />
                        <Text style={styles.templateHint}>
                          La próxima vez que llegue «{consumption.description.trim()}», se reparte sola así. Si llega por
                          otro monto, en la misma proporción.
                        </Text>
                      </>
                    )}
                  </View>
                )}

                {rowsValid && mineValid && balanced && <Text style={styles.outcome}>{outcome}</Text>}
                <Text style={formStyles.hint}>
                  Cada deuda queda en "Me deben": cuando te paguen, registras el pago ahí.
                </Text>

                {error && <Text style={formStyles.errorText}>{error}</Text>}

                <TouchableOpacity
                  style={[formStyles.submitBtn, !canSave && formStyles.submitBtnDisabled]}
                  onPress={handleSave}
                  disabled={!canSave}
                >
                  {isSaving
                    ? <ActivityIndicator color="#ffffff" />
                    : <Text style={formStyles.submitBtnText}>{submitLabel}</Text>}
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Dentro del Modal: en iOS un Modal que no es hijo del abierto no siempre aparece encima. */}
        <ConfirmDialog
          visible={!!templateToDelete}
          onClose={() => setTemplateToDelete(null)}
          icon="trash-outline"
          variant="danger"
          title="¿Eliminar la plantilla?"
          message={templateToDelete
            ? `«${templateToDelete.name}» deja de aparecer. Las deudas que ya anotaste con ella no cambian.`
            : undefined}
          confirmLabel="Eliminar"
          onConfirm={() => templateToDelete && void deleteTemplate(templateToDelete)}
        />
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  sectionLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginBottom: 8, marginLeft: 2 },
  debtorsLoading: { marginVertical: 12 },
  templates: { marginBottom: 4 },
  templateChips: { gap: 8 },
  templateNote: { color: '#c4b5fd', fontSize: 12, lineHeight: 17, marginTop: 8 },
  templateHint: { color: '#6b7280', fontSize: 11, lineHeight: 16, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
  },
  chipActive: { borderColor: '#a78bfa66', backgroundColor: '#a78bfa1a' },
  chipText: { flexShrink: 1, color: '#e5e7eb', fontSize: 13, fontWeight: '500' },
  chipTextActive: { color: '#c4b5fd', fontWeight: '600' },
  newChip: { borderStyle: 'dashed', borderColor: '#a78bfa66' },
  card: { marginTop: 12 },
  currencyNote: { color: '#fbbf24', fontSize: 12, lineHeight: 17, marginBottom: 6 },
  labelSpacing: { marginTop: 12 },
  balance: { marginTop: 10 },
  track: { height: 8, borderRadius: 4, backgroundColor: '#161D29', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  fillLeft: { backgroundColor: '#fbbf24' },
  fillDone: { backgroundColor: '#4ade80' },
  fillOver: { backgroundColor: '#f87171' },
  balanceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  balanceText: { fontSize: 13, fontWeight: '700' },
  left: { color: '#fbbf24' },
  done: { color: '#4ade80' },
  over: { color: '#f87171' },
  balanceTotal: { color: '#6b7280', fontSize: 12 },
  peopleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkText: { color: '#a78bfa', fontSize: 12, fontWeight: '600', marginBottom: 4 },
  personBlock: { marginTop: 10 },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  personLabel: { flex: 1, color: '#f9fafb', fontSize: 14, fontWeight: '600' },
  personInput: {
    backgroundColor: '#161D29',
    borderWidth: 1,
    borderColor: '#212835',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 9 : 6,
    color: '#ffffff',
    fontSize: 14,
  },
  personName: { flex: 1 },
  personAmount: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  personSymbol: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  personAmountInput: { width: 96, textAlign: 'right', fontWeight: '700' },
  removeBtn: { padding: 4 },
  spreadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  spreadBtnText: { color: '#c4b5fd', fontSize: 12, fontWeight: '600', flexShrink: 1 },
  templateSave: {
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  templateSaveRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  templateSaveText: { flex: 1, color: '#e5e7eb', fontSize: 14, fontWeight: '600' },
  templateNameInput: { marginTop: 10 },
  outcome: { color: '#e5e7eb', fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 14 },
  savedCard: {
    alignItems: 'center',
    gap: 8,
    padding: 20,
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#fbbf2466',
    backgroundColor: '#fbbf2410',
  },
  savedTitle: { color: '#ffffff', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' },
  planText: { flex: 1, color: '#d1d5db', fontSize: 13, lineHeight: 19 },
})
