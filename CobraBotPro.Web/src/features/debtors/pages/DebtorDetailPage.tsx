import { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, User, Loader2, AlertCircle, DollarSign, Trash2, Plus } from 'lucide-react'
import { useAccountsByDebtor } from '../../accounts-receivable/hooks/useAccountsByDebtor'
import { AccountCard } from '../../accounts-receivable/components/AccountCard'
import { CreateAccountReceivableDialog } from '../../accounts-receivable/components/CreateAccountReceivableDialog'
import { useDebtors } from '../hooks/useDebtors'
import { useUpdateDebtor } from '../hooks/useUpdateDebtor'
import { useDeleteDebtor } from '../hooks/useDeleteDebtor'
import { WhatsAppButton } from '../components/WhatsAppButton'
import { DebtorEditForm } from '../components/DebtorEditForm'
import { DebtorInfoHeader } from '../components/DebtorInfoHeader'
import { DebtorAccountsSummary } from '../components/DebtorAccountsSummary'
import { DebtorFilters } from '../components/DebtorFilters'
import { DeleteDebtorDialog } from '../components/DeleteDebtorDialog'
import { DebtorPaymentsList } from '../../payments/components/DebtorPaymentsList'
import { Button } from '../../../shared/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../shared/components/ui/tabs'
import type { SortField, SortDirection } from '../../accounts-receivable/types'

type PaymentFilter = 'unpaid' | 'paid' | 'all'

export function DebtorDetailPage() {
  const { debtorId } = useParams<{ debtorId: string }>()
  const navigate = useNavigate()
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('unpaid')
  const [sortField, setSortField] = useState<SortField>('dueDate')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isCreateDebtDialogOpen, setIsCreateDebtDialogOpen] = useState(false)
  const { data: debtors, isLoading: isLoadingDebtors } = useDebtors()

  const paidParam = paymentFilter === 'all' ? undefined : paymentFilter === 'paid'
  const { data: accounts, isFetching, isError, error } = useAccountsByDebtor(
    Number(debtorId),
    selectedDate || undefined,
    paidParam
  )
  const updateDebtor = useUpdateDebtor()
  const deleteDebtor = useDeleteDebtor()

  const debtor = debtors?.find(d => d.debtor_id === Number(debtorId))

  const handleEditClick = () => {
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
  }

  const handleSaveEdit = async (name: string, phone?: string) => {
    if (debtor) {
      await updateDebtor.mutateAsync({
        id: debtor.debtor_id,
        name,
        phone
      })
      setIsEditing(false)
    }
  }

  const handleDeleteClick = () => {
    setIsDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = () => {
    if (debtor) {
      deleteDebtor.mutate(debtor.debtor_id)
    }
  }

  const filteredTotalDebt = useMemo(() => {
    if (!accounts) return 0
    return accounts.reduce((sum, account) => sum + account.balance, 0)
  }, [accounts])

  // Calculate total unpaid debt (for cascade payment) - unfiltered
  const totalUnpaidDebt = useMemo(() => {
    if (!accounts) return 0
    return accounts
      .filter(account => !account.paid && account.balance > 0)
      .reduce((sum, account) => sum + account.balance, 0)
  }, [accounts])

  // Sort accounts based on selected field and direction
  const sortedAccounts = useMemo(() => {
    if (!accounts) return []

    const sorted = [...accounts].sort((a, b) => {
      let comparison = 0

      switch (sortField) {
        case 'dueDate':
          // Handle null due dates - push them to the end
          if (!a.due_date && !b.due_date) comparison = 0
          else if (!a.due_date) comparison = 1
          else if (!b.due_date) comparison = -1
          else comparison = new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
          break
        case 'amount':
          comparison = a.amount - b.amount
          break
        case 'debtorName':
          // For debtor detail page, this case won't be used
          // But kept for type compatibility
          comparison = 0
          break
      }

      return sortDirection === 'asc' ? comparison : -comparison
    })

    return sorted
  }, [accounts, sortField, sortDirection])

  const formatDateDisplay = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString('es-PE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  // Solo mostrar loader de pantalla completa en carga inicial (sin data previa)
  if (isLoadingDebtors) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Cargando cuentas del deudor...</p>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Error al cargar cuentas</h2>
          <p className="text-gray-400">{error?.message || 'Ocurrió un error desconocido'}</p>
          <Button
            onClick={() => navigate('/deudores')}
            className="mt-4"
          >
            Volver a Deudores
          </Button>
        </div>
      </div>
    )
  }
  console.log(debtor?.total_debt)
  console.log(filteredTotalDebt)
  return (
    <div className="h-full bg-gradient-to-br from-gray-900 via-gray-800 to-black overflow-auto">
      <div className="max-w-7xl mx-auto p-6 pt-16 md:pt-6">
        {/* Back button, Delete button and WhatsApp */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => navigate('/deudores')}
              className="bg-gray-800/90 border-gray-700 text-white hover:border-yellow-400 shadow-lg"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver
            </Button>
            <Button
              variant="outline"
              onClick={handleDeleteClick}
              className="bg-gray-800/90 border-red-700 text-red-400 hover:border-red-500 shadow-lg"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Eliminar
            </Button>
          </div>
          {debtor?.phone && (
            <WhatsAppButton
              debtorId={Number(debtorId)}
              selectedDate={selectedDate || undefined}
              hasPhone={!!debtor?.phone}
            />
          )}
        </div>

        {/* Debtor header - FIXED */}
        <div className="flex items-center gap-4 mb-6 bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="w-16 h-16 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-black" />
          </div>
          {isEditing && debtor ? (
            <DebtorEditForm
              initialName={debtor.name}
              initialPhone={debtor.phone}
              onSave={handleSaveEdit}
              onCancel={handleCancelEdit}
              isLoading={updateDebtor.isPending}
            />
          ) : (
            <DebtorInfoHeader
              debtorName={debtor?.name || `Deudor #${debtorId}`}
              phone={debtor?.phone}
              onEdit={handleEditClick}
            />
          )}
        </div>

        {/* Accounts summary - DYNAMIC */}
        <DebtorAccountsSummary
          accountCount={accounts?.length || 0}
          totalDebt={filteredTotalDebt}
          selectedDate={selectedDate || undefined}
          formatDateDisplay={formatDateDisplay}
        />

        {/* Tabs - Deudas y Pagos */}
        <Tabs defaultValue="deudas" className="mt-6">
          <TabsList>
            <TabsTrigger value="deudas">Deudas</TabsTrigger>
            <TabsTrigger value="pagos">Pagos</TabsTrigger>
          </TabsList>

          {/* Tab de Deudas */}
          <TabsContent value="deudas">
            {/* Filters - ALWAYS VISIBLE */}
            <DebtorFilters
              paymentFilter={paymentFilter}
              onPaymentFilterChange={setPaymentFilter}
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              onClearDate={() => setSelectedDate('')}
              sortField={sortField}
              onSortFieldChange={setSortField}
              sortDirection={sortDirection}
              onSortDirectionChange={setSortDirection}
            />

            {/* Accounts list */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">Cuentas por Cobrar</h2>
                <Button
                  onClick={() => setIsCreateDebtDialogOpen(true)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Agregar Deuda
                </Button>
              </div>
              {isFetching ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                </div>
              ) : sortedAccounts && sortedAccounts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sortedAccounts.map((account) => (
                    <AccountCard key={account.account_receivable_id} account={account} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 bg-gray-800 rounded-lg border border-gray-700">
                  <DollarSign className="w-16 h-16 text-gray-600 mb-4" />
                  <h3 className="text-lg font-bold text-white mb-2">Sin cuentas</h3>
                  <p className="text-gray-400">No hay cuentas con los filtros seleccionados</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Tab de Pagos */}
          <TabsContent value="pagos">
            <DebtorPaymentsList
              debtorId={Number(debtorId)}
              debtorName={debtor?.name || `Deudor #${debtorId}`}
              totalUnpaidDebt={totalUnpaidDebt}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Delete Dialog */}
      <DeleteDebtorDialog
        debtorName={debtor?.name || `Deudor #${debtorId}`}
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteDebtor.isPending}
      />

      {/* Create Account Receivable Dialog */}
      {debtor && (
        <CreateAccountReceivableDialog
          open={isCreateDebtDialogOpen}
          onOpenChange={setIsCreateDebtDialogOpen}
          debtorId={debtor.debtor_id}
          debtorName={debtor.name}
        />
      )}
    </div>
  )
}
