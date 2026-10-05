import { useState, useEffect, useMemo, useRef } from 'react'
import { useAtomValue } from 'jotai'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, type PieLabelRenderProps } from 'recharts'
import { useNavigate } from 'react-router-dom'
import { Receipt, Loader2, AlertCircle, Plus, Camera, List, LayoutGrid, ArrowUpDown, ArrowDown, ArrowUp, Info, ChevronDown, ChevronRight } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useExpenses } from '../hooks/useExpenses'
import { useExpenseSuperCategories } from '../hooks/useExpenseSuperCategories'
import { useReconcileExpenses } from '../hooks/useReconcileExpenses'
import { ExpenseCard } from '../components/ExpenseCard'
import { CreateExpenseDialog } from '../components/CreateExpenseDialog'
import { currencySymbol } from '../../settings/types'
import { localCurrencyAtom } from '../../settings/atoms/settingsAtom'

function formatDayLabel(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric'
  return d.toLocaleDateString('es-MX', opts)
}

function todayRange() {
  const d = new Date().toISOString().slice(0, 10)
  return { start: d, end: d }
}

function thisWeekRange() {
  const now = new Date()
  const day = now.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const mon = new Date(now); mon.setDate(now.getDate() + diff)
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6)
  return {
    start: mon.toISOString().slice(0, 10),
    end:   sun.toISOString().slice(0, 10),
  }
}

function currentMonthRange() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const lastDay = new Date(y, now.getMonth() + 1, 0).getDate()
  return {
    start: `${y}-${m}-01`,
    end: `${y}-${m}-${String(lastDay).padStart(2, '0')}`,
  }
}

function SuperCatInfoTooltip() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('touchstart', handleOutside)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('touchstart', handleOutside)
    }
  }, [open])

  return (
    <span
      ref={ref}
      className="relative text-gray-500 hover:text-gray-300 transition-colors cursor-pointer"
      onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(v => !v) }}
    >
      <Info className="w-3.5 h-3.5" />
      {open && (
        <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-56 bg-gray-700 border border-gray-600 text-gray-200 text-xs rounded-lg px-3 py-2 shadow-lg z-50 pointer-events-none">
          Muestra las super categorías junto con las categorías que no pertenecen a ninguna.
        </span>
      )}
    </span>
  )
}

export function ExpensesPage() {
  const navigate = useNavigate()
  const localCurrency = useAtomValue(localCurrencyAtom)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list')

  type PeriodFilter = 'today' | 'week' | 'month' | 'custom'
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('month')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set())
  const [sortBy, setSortBy] = useState<'amount' | 'date' | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [showSuperCategories, setShowSuperCategories] = useState(true)
  const [expandedSuperCats, setExpandedSuperCats] = useState<Set<string>>(new Set())

  const { startDate, endDate } = useMemo(() => {
    if (periodFilter === 'today') { const r = todayRange(); return { startDate: r.start, endDate: r.end } }
    if (periodFilter === 'week')  { const r = thisWeekRange(); return { startDate: r.start, endDate: r.end } }
    if (periodFilter === 'month') { const r = currentMonthRange(); return { startDate: r.start, endDate: r.end } }
    return { startDate: customStart, endDate: customEnd }
  }, [periodFilter, customStart, customEnd])

  const { data: expenses, isLoading, isError, error } = useExpenses(startDate, endDate)
  const { data: superCategories = [] } = useExpenseSuperCategories()
  const { mutate: reconcile, isPending: isReconciling } = useReconcileExpenses()

  const unreconciledCount = (expenses ?? []).filter(
    e => e.currency !== localCurrency && e.localCurrencyAmount == null
  ).length

  useEffect(() => {
    setSelectedCategories(new Set())
    setSortBy(null)
    setSortDir('desc')
  }, [startDate, endDate])

  function handleSort(key: 'amount' | 'date') {
    if (sortBy !== key) {
      setSortBy(key)
      setSortDir('desc')
    } else if (sortDir === 'desc') {
      setSortDir('asc')
    } else {
      setSortBy(null)
      setSortDir('desc')
    }
  }

  function toggleCategory(name: string) {
    setSelectedCategories(prev => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  const categoryToSuperCat = useMemo(() => {
    const map = new Map<number, { name: string; color: string }>()
    for (const sc of superCategories) {
      for (const cat of sc.categories) {
        map.set(cat.id, { name: sc.name, color: sc.color })
      }
    }
    return map
  }, [superCategories])

  const filteredExpenses = (() => {
    let base: NonNullable<typeof expenses>
    if (selectedCategories.size === 0) {
      base = expenses ?? []
    } else if (showSuperCategories && superCategories.length > 0) {
      base = (expenses ?? []).filter(e => {
        const superCat = e.categoryId != null ? categoryToSuperCat.get(e.categoryId) : undefined
        const key = superCat ? superCat.name : (e.categoryName ?? 'Sin categoría')
        return selectedCategories.has(key)
      })
    } else {
      base = (expenses ?? []).filter(e => selectedCategories.has(e.categoryName ?? 'Sin categoría'))
    }
    if (sortBy === 'amount') {
      return [...base].sort((a, b) =>
        sortDir === 'desc'
          ? Number(b.amount) - Number(a.amount)
          : Number(a.amount) - Number(b.amount)
      )
    }
    if (sortBy === 'date') {
      return [...base].sort((a, b) =>
        sortDir === 'desc'
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date)
      )
    }
    return base
  })()

  const currencyTotals = filteredExpenses.reduce<Record<string, number>>((acc, e) => {
    const c = e.currency ?? 'PEN'
    acc[c] = (acc[c] ?? 0) + Number(e.amount)
    return acc
  }, {})
  const currencyEntries = Object.entries(currencyTotals)

  const foreignCurrencies = currencyEntries.filter(([c]) => c !== localCurrency)
  const hasMultiCurrency = foreignCurrencies.length > 0

  const grandTotalLocal = useMemo(() => {
    const localTotal = filteredExpenses
      .filter(e => (e.currency ?? 'PEN') === localCurrency)
      .reduce((sum, e) => sum + Number(e.amount), 0)

    const foreignInLocal = filteredExpenses
      .filter(e => (e.currency ?? 'PEN') !== localCurrency)
      .reduce((sum, e) => sum + (e.localCurrencyAmount != null ? Number(e.localCurrencyAmount) : 0), 0)

    const hasUnknown = filteredExpenses.some(
      e => (e.currency ?? 'PEN') !== localCurrency && e.localCurrencyAmount == null
    )

    return { total: localTotal + foreignInLocal, hasUnknown }
  }, [filteredExpenses, localCurrency])

  const allExpensesGrandTotal = useMemo(() => {
    const all = expenses ?? []
    const localTotal = all
      .filter(e => (e.currency ?? 'PEN') === localCurrency)
      .reduce((sum, e) => sum + Number(e.amount), 0)

    const foreignInLocal = all
      .filter(e => (e.currency ?? 'PEN') !== localCurrency)
      .reduce((sum, e) => sum + (e.localCurrencyAmount != null ? Number(e.localCurrencyAmount) : 0), 0)

    const hasUnknown = all.some(
      e => (e.currency ?? 'PEN') !== localCurrency && e.localCurrencyAmount == null
    )

    return { total: localTotal + foreignInLocal, hasUnknown }
  }, [expenses, localCurrency])

  const categoryTotals = Object.values(
    (expenses ?? []).reduce<Record<string, { name: string; color: string; totalByCurrency: Record<string, number> }>>(
      (acc, e) => {
        const key = e.categoryName ?? '__none__'
        const currency = e.currency ?? 'PEN'
        if (!acc[key]) acc[key] = { name: e.categoryName ?? 'Sin categoría', color: e.categoryColor ?? '#6b7280', totalByCurrency: {} }
        acc[key].totalByCurrency[currency] = (acc[key].totalByCurrency[currency] ?? 0) + Number(e.amount)
        return acc
      },
      {}
    )
  ).sort((a, b) => {
    const sumA = Object.values(a.totalByCurrency).reduce((s, v) => s + v, 0)
    const sumB = Object.values(b.totalByCurrency).reduce((s, v) => s + v, 0)
    return sumB - sumA
  })

  const displayTotals = useMemo(() => {
    if (!showSuperCategories || superCategories.length === 0) {
      return categoryTotals.map(c => ({ ...c, isSuperCategory: false }))
    }

    const acc: Record<string, { name: string; color: string; totalByCurrency: Record<string, number>; isSuperCategory: boolean }> = {}
    for (const expense of expenses ?? []) {
      const superCat = expense.categoryId != null ? categoryToSuperCat.get(expense.categoryId) : undefined
      const key = superCat ? `__sc__${superCat.name}` : (expense.categoryName ?? '__none__')
      const label = superCat ? superCat.name : (expense.categoryName ?? 'Sin categoría')
      const color = superCat ? superCat.color : (expense.categoryColor ?? '#6b7280')
      const currency = expense.currency ?? 'PEN'
      if (!acc[key]) acc[key] = { name: label, color, totalByCurrency: {}, isSuperCategory: !!superCat }
      acc[key].totalByCurrency[currency] = (acc[key].totalByCurrency[currency] ?? 0) + Number(expense.amount)
    }
    return Object.values(acc).sort((a, b) => {
      const sumA = Object.values(a.totalByCurrency).reduce((s, v) => s + v, 0)
      const sumB = Object.values(b.totalByCurrency).reduce((s, v) => s + v, 0)
      return sumB - sumA
    })
  }, [showSuperCategories, superCategories, categoryTotals, expenses, categoryToSuperCat])

  const superCategoryChildren = useMemo(() => {
    const map = new Map<string, Array<{ name: string; color: string; totalByCurrency: Record<string, number> }>>()
    for (const expense of expenses ?? []) {
      const superCat = expense.categoryId != null ? categoryToSuperCat.get(expense.categoryId) : undefined
      if (!superCat) continue
      const label = expense.categoryName ?? 'Sin categoría'
      if (!map.has(superCat.name)) map.set(superCat.name, [])
      const children = map.get(superCat.name)!
      let child = children.find(c => c.name === label)
      if (!child) {
        child = { name: label, color: expense.categoryColor ?? '#6b7280', totalByCurrency: {} }
        children.push(child)
      }
      const currency = expense.currency ?? 'PEN'
      child.totalByCurrency[currency] = (child.totalByCurrency[currency] ?? 0) + Number(expense.amount)
    }
    return map
  }, [expenses, categoryToSuperCat])

  const filteredLocalByCurrency = useMemo(() => {
    const map = new Map<string, { total: number; hasUnknown: boolean }>()
    for (const e of filteredExpenses) {
      const c = e.currency ?? 'PEN'
      if (c === localCurrency) continue
      if (!map.has(c)) map.set(c, { total: 0, hasUnknown: false })
      const entry = map.get(c)!
      if (e.localCurrencyAmount != null) entry.total += Number(e.localCurrencyAmount)
      else entry.hasUnknown = true
    }
    return map
  }, [filteredExpenses, localCurrency])

  const categoryLocalAmounts = useMemo(() => {
    const map = new Map<string, Record<string, { total: number; hasUnknown: boolean }>>()
    for (const expense of expenses ?? []) {
      const c = expense.currency ?? 'PEN'
      if (c === localCurrency) continue
      const superCat = showSuperCategories && superCategories.length > 0
        ? (expense.categoryId != null ? categoryToSuperCat.get(expense.categoryId) : undefined)
        : undefined
      const key = superCat ? superCat.name : (expense.categoryName ?? 'Sin categoría')
      if (!map.has(key)) map.set(key, {})
      const currMap = map.get(key)!
      if (!currMap[c]) currMap[c] = { total: 0, hasUnknown: false }
      if (expense.localCurrencyAmount != null) currMap[c].total += Number(expense.localCurrencyAmount)
      else currMap[c].hasUnknown = true
    }
    return map
  }, [expenses, localCurrency, showSuperCategories, superCategories, categoryToSuperCat])

  const childLocalAmounts = useMemo(() => {
    const map = new Map<string, Map<string, Record<string, { total: number; hasUnknown: boolean }>>>()
    for (const expense of expenses ?? []) {
      const c = expense.currency ?? 'PEN'
      if (c === localCurrency) continue
      const superCat = expense.categoryId != null ? categoryToSuperCat.get(expense.categoryId) : undefined
      if (!superCat) continue
      const childName = expense.categoryName ?? 'Sin categoría'
      if (!map.has(superCat.name)) map.set(superCat.name, new Map())
      const childMap = map.get(superCat.name)!
      if (!childMap.has(childName)) childMap.set(childName, {})
      const currMap = childMap.get(childName)!
      if (!currMap[c]) currMap[c] = { total: 0, hasUnknown: false }
      if (expense.localCurrencyAmount != null) currMap[c].total += Number(expense.localCurrencyAmount)
      else currMap[c].hasUnknown = true
    }
    return map
  }, [expenses, localCurrency, categoryToSuperCat])

  function localEquivSpan(localData: { total: number; hasUnknown: boolean } | undefined) {
    if (!localData || (localData.total === 0 && localData.hasUnknown)) return null
    return (
      <span className="text-gray-400 font-normal mx-2 text-[0.85em]">
        ({localData.hasUnknown ? '~' : ''}{currencySymbol(localCurrency)}{localData.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })})
      </span>
    )
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-green-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Cargando gastos...</p>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Error al cargar gastos</h2>
          <p className="text-gray-400">{error?.message || 'Ocurrió un error desconocido'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full bg-gradient-to-br from-gray-900 via-gray-800 to-black overflow-auto">
      <div className="max-w-3xl mx-auto p-4 sm:p-6 pt-16 md:pt-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">Mis Gastos</h1>
            <p className="text-gray-400">
              {expenses?.length ?? 0}{' '}
              {expenses?.length === 1 ? 'gasto' : 'gastos'}
            </p>
          </div>
          <div className="flex flex-col gap-2 flex-shrink-0">
            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-green-600 hover:bg-green-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Nuevo Gasto
            </Button>
            <Button
              onClick={() => navigate('/expenses/import')}
              variant="outline"
              className="border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              <Camera className="w-4 h-4 mr-2" />
              Importar desde foto
            </Button>
          </div>
        </div>

        {/* Reconcile banner */}
        {unreconciledCount > 0 && (
          <div className="flex items-center justify-between gap-3 bg-yellow-900/30 border border-yellow-700/50 rounded-lg px-4 py-3 mb-4">
            <p className="text-yellow-300 text-sm">
              {unreconciledCount} {unreconciledCount === 1 ? 'gasto sin' : 'gastos sin'} conversión a moneda local
            </p>
            <Button
              size="sm"
              onClick={() => reconcile()}
              disabled={isReconciling}
              className="bg-yellow-600 hover:bg-yellow-700 text-white flex-shrink-0"
            >
              {isReconciling ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Reconciliar'}
            </Button>
          </div>
        )}

        {/* Period filter */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {(['today', 'week', 'month', 'custom'] as const).map(opt => (
            <button
              key={opt}
              onClick={() => {
                if (opt === 'custom' && !customStart && !customEnd) {
                  const r = currentMonthRange()
                  setCustomStart(r.start)
                  setCustomEnd(r.end)
                }
                setPeriodFilter(opt)
              }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
                periodFilter === opt
                  ? 'bg-green-600 border-green-600 text-white'
                  : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-gray-200'
              }`}
            >
              {opt === 'today' ? 'Hoy'
               : opt === 'week'  ? 'Esta semana'
               : opt === 'month' ? 'Este mes'
               :                   'Período'}
            </button>
          ))}

          {periodFilter === 'custom' && (
            <>
              <input
                type="date"
                value={customStart}
                onChange={e => setCustomStart(e.target.value)}
                className="bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              <span className="text-gray-500 text-sm">—</span>
              <input
                type="date"
                value={customEnd}
                onChange={e => setCustomEnd(e.target.value)}
                className="bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </>
          )}
        </div>

        {/* View toggle */}
        {expenses && expenses.length > 0 && (
          <div className="flex items-center gap-1 mb-4 bg-gray-800 border border-gray-700 rounded-lg p-1 w-fit">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'list' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <List className="w-4 h-4" />
              Lista
            </button>
            <button
              onClick={() => { setViewMode('grouped'); setSelectedCategories(new Set()); setSortBy(null); setSortDir('desc') }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'grouped' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              Por categoría
            </button>
          </div>
        )}

        {/* Total card */}
        {viewMode === 'list' && expenses && expenses.length > 0 && (
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 mb-4">
            <p className="text-gray-400 text-sm">
              {startDate} — {endDate}
            </p>
            {currencyEntries.length > 1 ? (
              <div className="flex gap-6 mt-1">
                {currencyEntries.map(([currency, total]) => (
                  <div key={currency}>
                    <p className="text-3xl font-bold text-green-400">
                      {currencySymbol(currency)}{total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-gray-500 text-xs mt-0.5">{currency}</p>
                  </div>
                ))}
              </div>
            ) : currencyEntries.length === 1 ? (
              <p className="text-4xl font-bold text-green-400 mt-1">
                {currencySymbol(currencyEntries[0][0])}{currencyEntries[0][1].toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                {currencyEntries[0][0] !== localCurrency && localEquivSpan(filteredLocalByCurrency.get(currencyEntries[0][0]))}
              </p>
            ) : (
              <p className="text-4xl font-bold text-green-400 mt-1">-</p>
            )}
            <p className="text-gray-400 text-sm mt-1">Total del período</p>
            {hasMultiCurrency && (
              <div className="mt-3 pt-3 border-t border-gray-700 space-y-1">
                {currencyEntries.map(([currency, total]) => (
                  <div key={currency} className="flex justify-between text-sm">
                    <span className="text-gray-400">Total {currency}</span>
                    <span className="text-gray-200">
                      {currency !== localCurrency && localEquivSpan(filteredLocalByCurrency.get(currency))}
                      {currencySymbol(currency)}{total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between text-sm font-semibold pt-1">
                  <span className="text-gray-300">Gran total ({localCurrency}){grandTotalLocal.hasUnknown ? ' ~' : ''}</span>
                  <span className="text-green-400">{currencySymbol(localCurrency)}{grandTotalLocal.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Category chips + sort button (list view only) */}
        {viewMode === 'list' && expenses && expenses.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {superCategories.length > 0 && (
              <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer select-none w-full">
                <input
                  type="checkbox"
                  checked={showSuperCategories}
                  onChange={e => { setShowSuperCategories(e.target.checked); setSelectedCategories(new Set()) }}
                  className="w-4 h-4 accent-indigo-500"
                />
                Mostrar super categorías
                <SuperCatInfoTooltip />
              </label>
            )}
            {(showSuperCategories && superCategories.length > 0 ? displayTotals : categoryTotals).length > 1 &&
              (showSuperCategories && superCategories.length > 0 ? displayTotals : categoryTotals).map(cat => {
              const active = selectedCategories.has(cat.name)
              return (
                <button
                  key={cat.name}
                  onClick={() => toggleCategory(cat.name)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                    active
                      ? 'border-transparent text-white'
                      : 'border-gray-600 text-gray-400 hover:border-gray-400 hover:text-gray-200'
                  }`}
                  style={active ? { backgroundColor: cat.color } : undefined}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: active ? 'white' : cat.color }} />
                  {cat.name}
                </button>
              )
            })}
            {selectedCategories.size > 0 && (
              <button
                onClick={() => setSelectedCategories(new Set())}
                className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
              >
                Limpiar
              </button>
            )}
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => handleSort('date')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                  sortBy === 'date'
                    ? 'border-green-500 text-green-400'
                    : 'border-gray-600 text-gray-400 hover:border-gray-400 hover:text-gray-200'
                }`}
              >
                {sortBy === 'date' && sortDir === 'desc' ? <ArrowDown className="w-3.5 h-3.5" /> :
                 sortBy === 'date' && sortDir === 'asc'  ? <ArrowUp   className="w-3.5 h-3.5" /> :
                                                           <ArrowUpDown className="w-3.5 h-3.5" />}
                Fecha
              </button>
              <button
                onClick={() => handleSort('amount')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                  sortBy === 'amount'
                    ? 'border-green-500 text-green-400'
                    : 'border-gray-600 text-gray-400 hover:border-gray-400 hover:text-gray-200'
                }`}
              >
                {sortBy === 'amount' && sortDir === 'desc' ? <ArrowDown className="w-3.5 h-3.5" /> :
                 sortBy === 'amount' && sortDir === 'asc'  ? <ArrowUp   className="w-3.5 h-3.5" /> :
                                                             <ArrowUpDown className="w-3.5 h-3.5" />}
                Monto
              </button>
            </div>
          </div>
        )}

        {/* Content */}
        {!expenses || expenses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mb-6">
              <Receipt className="w-10 h-10 text-gray-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Sin gastos registrados</h2>
            <p className="text-gray-400 mb-6">Comienza registrando tu primer gasto</p>
            <Button onClick={() => setIsCreateDialogOpen(true)} className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-2" />
              Registrar Gasto
            </Button>
          </div>
        ) : viewMode === 'list' ? (
          <>
            {sortBy === 'amount' ? (
            <div className="space-y-3">
              {filteredExpenses.map(expense => (
                <ExpenseCard key={expense.id} expense={expense} />
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              {filteredExpenses.reduce<{ date: string; expenses: typeof filteredExpenses }[]>(
                (acc, e) => {
                  const day = e.date.slice(0, 10)
                  const existing = acc.find(g => g.date === day)
                  if (existing) existing.expenses.push(e)
                  else acc.push({ date: day, expenses: [e] })
                  return acc
                }, []
              ).map(({ date, expenses: dayExpenses }) => (
                <div key={date}>
                  <p className="text-gray-500 text-xs font-medium uppercase tracking-wide mb-2">
                    {formatDayLabel(date)}
                  </p>
                  <div className="space-y-3">
                    {dayExpenses.map(expense => (
                      <ExpenseCard key={expense.id} expense={expense} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          </>
        ) : (
          <div className="space-y-4">
            {/* Checkbox super categorías */}
            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showSuperCategories}
                onChange={e => { setShowSuperCategories(e.target.checked); setExpandedSuperCats(new Set()) }}
                className="w-4 h-4 accent-indigo-500"
              />
              Mostrar super categorías
              <SuperCatInfoTooltip />
            </label>
            {(() => {
              const catLocalTotal = (catName: string, totalByCurrency: Record<string, number>): number => {
                const localAmt = totalByCurrency[localCurrency] ?? 0
                const foreignAmt = Object.values(categoryLocalAmounts.get(catName) ?? {})
                  .reduce((s, data) => s + data.total, 0)
                return localAmt + foreignAmt
              }
              const chartData = displayTotals
                .map(cat => ({
                  name: cat.name,
                  color: cat.color,
                  total: catLocalTotal(cat.name, cat.totalByCurrency),
                }))
                .filter(c => c.total > 0)
              const RADIAN = Math.PI / 180
              const renderCustomLabel = ({ cx, cy, midAngle, outerRadius, name, fill }: PieLabelRenderProps) => {
                const angle = -(midAngle as number) * RADIAN
                const cos = Math.cos(angle)
                const sin = Math.sin(angle)
                const cxN = cx as number
                const cyN = cy as number
                const outerR = outerRadius as number
                const sx = cxN + (outerR + 4) * cos
                const sy = cyN + (outerR + 4) * sin
                const ex = cxN + (outerR + 20) * cos
                const ey = cyN + (outerR + 20) * sin
                const tx = cxN + (outerR + 28) * cos
                const ty = cyN + (outerR + 28) * sin
                return (
                  <g>
                    <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={fill as string} strokeWidth={1.5} />
                    <text x={tx} y={ty} fill="white" textAnchor={tx > cxN ? 'start' : 'end'} dominantBaseline="central" fontSize={11}>
                      {name}
                    </text>
                  </g>
                )
              }
              return (
                <>
                  {chartData.length > 0 && (
                    <div className="relative">
                      <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                          <Pie data={chartData} cx="50%" cy="50%" innerRadius={65} outerRadius={95} dataKey="total" nameKey="name" label={renderCustomLabel} labelLine={false}>
                            {chartData.map((cat) => <Cell key={cat.name} fill={cat.color} />)}
                          </Pie>
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                            formatter={(value, name) => [`${Number(value).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`, name]}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                  {/* Totals by currency */}
                  {currencyEntries.length > 0 && (
                    <div className="flex gap-6 px-1">
                      {currencyEntries.map(([currency, total]) => (
                        <div key={currency}>
                          <p className="text-2xl font-bold text-green-400">
                            {currencySymbol(currency)}{total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                          </p>
                          <p className="text-gray-500 text-xs mt-0.5">{currency} · Total del período</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Grand total in local currency (multi-currency) */}
                  {hasMultiCurrency && (
                    <div className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 space-y-1">
                      {currencyEntries.map(([currency, total]) => (
                        <div key={currency} className="flex justify-between text-sm">
                          <span className="text-gray-400">Total {currency}</span>
                          <span className="text-gray-200">
                            {currency !== localCurrency && localEquivSpan(filteredLocalByCurrency.get(currency))}
                            {currencySymbol(currency)}{total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))}
                      <div className="flex justify-between text-sm font-semibold pt-1 border-t border-gray-700">
                        <span className="text-gray-300">Gran total ({localCurrency}){allExpensesGrandTotal.hasUnknown ? ' ~' : ''}</span>
                        <span className="text-green-400">{currencySymbol(localCurrency)}{allExpensesGrandTotal.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  )}
                  <div className="space-y-2">
                    {(() => {
                      const grandTotal = chartData.reduce((s, c) => s + c.total, 0)
                      return displayTotals.map((cat) => {
                        const catTotal = catLocalTotal(cat.name, cat.totalByCurrency)
                        const pct = grandTotal > 0 ? (catTotal / grandTotal) * 100 : 0
                        const isExpanded = expandedSuperCats.has(cat.name)
                        const children = superCategoryChildren.get(cat.name) ?? []
                        return (
                          <div key={cat.name}>
                            <div
                              className={`flex items-center justify-between bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 ${cat.isSuperCategory ? 'cursor-pointer hover:bg-gray-750' : ''}`}
                              onClick={cat.isSuperCategory ? () => setExpandedSuperCats(prev => {
                                const next = new Set(prev)
                                if (next.has(cat.name)) next.delete(cat.name)
                                else next.add(cat.name)
                                return next
                              }) : undefined}
                            >
                              <div className="flex items-center gap-2">
                                {cat.isSuperCategory
                                  ? (isExpanded ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />)
                                  : <span className="w-4 h-4" />}
                                <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                                <span className="font-medium text-white">{cat.name}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-xs text-gray-400">{pct.toFixed(1)}%</span>
                                <div className="flex flex-col items-end gap-0.5">
                                  {Object.entries(cat.totalByCurrency).map(([currency, total]) => {
                                    const localData = currency !== localCurrency ? categoryLocalAmounts.get(cat.name)?.[currency] : undefined
                                    return (
                                      <span key={currency} className="text-sm font-semibold text-green-400">
                                        {localData && localEquivSpan(localData)}
                                        {currencySymbol(currency)}{total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                      </span>
                                    )
                                  })}
                                </div>
                              </div>
                            </div>
                            {cat.isSuperCategory && isExpanded && children.map(child => (
                              <div key={child.name} className="flex items-center justify-between bg-gray-800/60 border border-gray-700/60 rounded-xl px-4 py-2 mt-1 ml-6">
                                <div className="flex items-center gap-2">
                                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: child.color }} />
                                  <span className="text-sm text-gray-300">{child.name}</span>
                                </div>
                                <div className="flex flex-col items-end gap-0.5">
                                  {Object.entries(child.totalByCurrency).map(([currency, total]) => {
                                    const localData = currency !== localCurrency ? childLocalAmounts.get(cat.name)?.get(child.name)?.[currency] : undefined
                                    return (
                                      <span key={currency} className="text-sm text-green-400/80">
                                        {localData && localEquivSpan(localData)}
                                        {currencySymbol(currency)}{total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                      </span>
                                    )
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        )
                      })
                    })()}
                  </div>
                </>
              )
            })()}
          </div>
        )}
      </div>

      <CreateExpenseDialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen} />
    </div>
  )
}
