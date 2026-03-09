import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Receipt, Loader2, AlertCircle, Plus, Camera, List, LayoutGrid, ArrowUpDown, ArrowDown, ArrowUp } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useExpenses } from '../hooks/useExpenses'
import { ExpenseCard } from '../components/ExpenseCard'
import { CreateExpenseDialog } from '../components/CreateExpenseDialog'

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

export function ExpensesPage() {
  const navigate = useNavigate()
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list')

  const defaultRange = currentMonthRange()
  const [startDate, setStartDate] = useState(defaultRange.start)
  const [endDate, setEndDate] = useState(defaultRange.end)
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set())
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc' | null>(null)

  const { data: expenses, isLoading, isError, error } = useExpenses(startDate, endDate)

  useEffect(() => {
    setSelectedCategories(new Set())
    setSortOrder(null)
  }, [startDate, endDate])

  function toggleSort() {
    setSortOrder(prev => prev === null ? 'desc' : prev === 'desc' ? 'asc' : null)
  }

  function toggleCategory(name: string) {
    setSelectedCategories(prev => {
      const next = new Set(prev)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })
  }

  const filteredExpenses = (() => {
    const base = selectedCategories.size === 0
      ? (expenses ?? [])
      : (expenses ?? []).filter(e => selectedCategories.has(e.categoryName ?? 'Sin categoría'))
    if (sortOrder === null) return base
    return [...base].sort((a, b) =>
      sortOrder === 'desc'
        ? Number(b.amount) - Number(a.amount)
        : Number(a.amount) - Number(b.amount)
    )
  })()

  const filteredTotalPEN = filteredExpenses.filter(e => (e.currency ?? 'PEN') === 'PEN').reduce((sum, e) => sum + Number(e.amount), 0)
  const filteredTotalUSD = filteredExpenses.filter(e => e.currency === 'USD').reduce((sum, e) => sum + Number(e.amount), 0)
  const hasBothCurrencies = filteredTotalPEN > 0 && filteredTotalUSD > 0

  const categoryTotals = Object.values(
    (expenses ?? []).reduce<Record<string, { name: string; color: string; total: number }>>(
      (acc, e) => {
        const key = e.categoryName ?? '__none__'
        if (!acc[key]) acc[key] = { name: e.categoryName ?? 'Sin categoría', color: e.categoryColor ?? '#6b7280', total: 0 }
        acc[key].total += Number(e.amount)
        return acc
      },
      {}
    )
  ).sort((a, b) => b.total - a.total)

  const isCurrentMonth =
    startDate === defaultRange.start && endDate === defaultRange.end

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

        {/* Date filter */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <span className="text-gray-500 text-sm">—</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          {!isCurrentMonth && (
            <button
              onClick={() => { setStartDate(defaultRange.start); setEndDate(defaultRange.end) }}
              className="text-xs text-green-400 hover:text-green-300 transition-colors"
            >
              Este mes
            </button>
          )}
        </div>

        {/* Total card */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 mb-6">
          <p className="text-gray-400 text-sm">
            {startDate} — {endDate}
          </p>
          {hasBothCurrencies ? (
            <div className="flex gap-6 mt-1">
              <div>
                <p className="text-3xl font-bold text-green-400">
                  S/{filteredTotalPEN.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-gray-500 text-xs mt-0.5">Soles</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-green-400">
                  ${filteredTotalUSD.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-gray-500 text-xs mt-0.5">Dólares</p>
              </div>
            </div>
          ) : (
            <p className="text-4xl font-bold text-green-400 mt-1">
              {filteredTotalUSD > 0 ? '$' : 'S/'}{(filteredTotalUSD > 0 ? filteredTotalUSD : filteredTotalPEN).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            </p>
          )}
          <p className="text-gray-400 text-sm mt-1">Total del período</p>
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
              onClick={() => { setViewMode('grouped'); setSelectedCategories(new Set()); setSortOrder(null) }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'grouped' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              Por categoría
            </button>
          </div>
        )}

        {/* Category chips + sort button (list view only) */}
        {viewMode === 'list' && expenses && expenses.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {categoryTotals.length > 1 && categoryTotals.map(cat => {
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
            <button
              onClick={toggleSort}
              className={`ml-auto flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                sortOrder !== null
                  ? 'border-green-500 text-green-400'
                  : 'border-gray-600 text-gray-400 hover:border-gray-400 hover:text-gray-200'
              }`}
            >
              {sortOrder === 'desc' ? <ArrowDown className="w-3.5 h-3.5" /> :
               sortOrder === 'asc'  ? <ArrowUp   className="w-3.5 h-3.5" /> :
                                      <ArrowUpDown className="w-3.5 h-3.5" />}
              Monto
            </button>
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
          <div className="space-y-3">
            {filteredExpenses.map((expense) => (
              <ExpenseCard key={expense.id} expense={expense} />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {categoryTotals.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                  <span className="font-medium text-white">{cat.name}</span>
                </div>
                <span className="text-sm font-semibold text-green-400">
                  S/{cat.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <CreateExpenseDialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen} />
    </div>
  )
}
