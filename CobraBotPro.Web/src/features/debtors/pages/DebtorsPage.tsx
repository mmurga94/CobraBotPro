import { useState } from 'react'
import { Users, Loader2, AlertCircle, Plus } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useDebtors } from '../hooks/useDebtors'
import { DebtorCard } from '../components/DebtorCard'
import { DebtorDueDateFilter } from '../components/DebtorDueDateFilter'
import { CreateDebtorDialog } from '../components/CreateDebtorDialog'

export function DebtorsPage() {
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [isFilterExpanded, setIsFilterExpanded] = useState(false)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const { data: debtors, isLoading, isError, error } = useDebtors(selectedDate || undefined)

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Cargando deudores...</p>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Error al cargar deudores</h2>
          <p className="text-gray-400">{error?.message || 'Ocurrió un error desconocido'}</p>
        </div>
      </div>
    )
  }

  if (!debtors || debtors.length === 0) {
    return (
      <div className="h-full bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="h-full flex items-center justify-center">
          <div className="text-center">
            <div className="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="w-12 h-12 text-gray-400" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-3">No hay deudores registrados</h1>
            <p className="text-gray-400 text-lg mb-6">Comienza agregando tu primer deudor</p>

            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Crear Deudor
            </Button>
          </div>
        </div>

        {/* Create Debtor Dialog */}
        <CreateDebtorDialog
          open={isCreateDialogOpen}
          onOpenChange={setIsCreateDialogOpen}
        />
      </div>
    )
  }

  return (
    <div className="h-full bg-gradient-to-br from-gray-900 via-gray-800 to-black overflow-auto">
      <div className="max-w-7xl mx-auto p-6 pt-16 md:pt-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Gestión de Deudores</h1>
            <p className="text-gray-400">
              {debtors.length} {debtors.length === 1 ? 'deudor registrado' : 'deudores registrados'}
            </p>
          </div>
          <Button
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Crear Deudor
          </Button>
        </div>

        <DebtorDueDateFilter
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          onClearDate={() => setSelectedDate('')}
          debtorCount={debtors.length}
          isExpanded={isFilterExpanded}
          onToggleExpanded={setIsFilterExpanded}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {debtors.map((debtor) => (
            <DebtorCard key={debtor.debtor_id} debtor={debtor} selectedDate={selectedDate || undefined} />
          ))}
        </div>
      </div>

      {/* Create Debtor Dialog */}
      <CreateDebtorDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />
    </div>
  )
}
