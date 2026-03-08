import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Receipt, Loader2, AlertCircle, Plus, Camera } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useExpenses } from '../hooks/useExpenses'
import { ExpenseCard } from '../components/ExpenseCard'
import { CreateExpenseDialog } from '../components/CreateExpenseDialog'

function getCurrentMonthTotal(expenses: { amount: number; date: string }[]) {
  const now = new Date()
  return expenses
    .filter((e) => {
      const d = new Date(e.date)
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    })
    .reduce((sum, e) => sum + e.amount, 0)
}

export function ExpensesPage() {
  const navigate = useNavigate()
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const { data: expenses, isLoading, isError, error } = useExpenses()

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

  const monthTotal = getCurrentMonthTotal(expenses ?? [])
  const monthName = new Date().toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })

  return (
    <div className="h-full bg-gradient-to-br from-gray-900 via-gray-800 to-black overflow-auto">
      <div className="max-w-3xl mx-auto p-6 pt-16 md:pt-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">Mis Gastos</h1>
            <p className="text-gray-400">
              {expenses?.length ?? 0}{' '}
              {expenses?.length === 1 ? 'gasto registrado' : 'gastos registrados'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => navigate('/expenses/import')}
              variant="outline"
              className="border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              <Camera className="w-4 h-4 mr-2" />
              Importar desde foto
            </Button>
            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-green-600 hover:bg-green-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Nuevo Gasto
            </Button>
          </div>
        </div>

        {/* Monthly total card */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 mb-6">
          <p className="text-gray-400 text-sm capitalize">{monthName}</p>
          <p className="text-4xl font-bold text-green-400 mt-1">
            ${monthTotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-gray-400 text-sm mt-1">Total del mes</p>
        </div>

        {/* Expense list */}
        {!expenses || expenses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mb-6">
              <Receipt className="w-10 h-10 text-gray-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Sin gastos registrados</h2>
            <p className="text-gray-400 mb-6">Comienza registrando tu primer gasto</p>
            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-green-600 hover:bg-green-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Registrar Gasto
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {expenses.map((expense) => (
              <ExpenseCard key={expense.id} expense={expense} />
            ))}
          </div>
        )}
      </div>

      <CreateExpenseDialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen} />
    </div>
  )
}
