import { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, User, Loader2, AlertCircle, DollarSign, X } from 'lucide-react'
import { useAccountsByDebtor } from '../../accounts-receivable/hooks/useAccountsByDebtor'
import { AccountCard } from '../../accounts-receivable/components/AccountCard'
import { useDebtors } from '../hooks/useDebtors'
import { useUpdateDebtor } from '../hooks/useUpdateDebtor'
import { WhatsAppButton } from '../components/WhatsAppButton'
import { DebtorEditForm } from '../components/DebtorEditForm'
import { DebtorInfoHeader } from '../components/DebtorInfoHeader'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'

export function DebtorDetailPage() {
  const { debtorId } = useParams<{ debtorId: string }>()
  const navigate = useNavigate()
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [isEditing, setIsEditing] = useState(false)
  const { data: debtors } = useDebtors()
  const { data: accounts, isLoading, isError, error } = useAccountsByDebtor(Number(debtorId), selectedDate || undefined)
  const updateDebtor = useUpdateDebtor()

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

  const filteredTotalDebt = useMemo(() => {
    if (!accounts || !selectedDate) return null
    return accounts.reduce((sum, account) => sum + account.balance, 0)
  }, [accounts, selectedDate])

  const formatDateDisplay = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString('es-PE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-black">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Cargando cuentas del deudor...</p>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="h-full flex items-center justify-center bg-black">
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

  if (!accounts || accounts.length === 0) {
    return (
      <div className="h-full bg-black overflow-auto">
        <div className="max-w-7xl mx-auto p-6 pt-16 md:pt-6">
          <Button
            variant="outline"
            onClick={() => navigate('/deudores')}
            className="mb-6 border-gray-700 text-gray-300 hover:bg-gray-800"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver
          </Button>

          <div className="flex items-center gap-4 mb-8 bg-gray-800 p-6 rounded-lg border border-gray-700">
            <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">{debtor?.name || `Deudor #${debtorId}`}</h1>
              <p className="text-gray-400">Deuda total: S/ {debtor?.total_debt.toFixed(2) || '0.00'}</p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center py-12">
            <DollarSign className="w-16 h-16 text-gray-600 mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Sin cuentas registradas</h2>
            <p className="text-gray-400">Este deudor no tiene cuentas por cobrar</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full bg-black overflow-auto">
      <div className="max-w-7xl mx-auto p-6 pt-16 md:pt-6">
        {/* Back button and WhatsApp */}
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="outline"
            onClick={() => navigate('/deudores')}
            className="border-gray-700 text-gray-300 hover:bg-gray-800"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver
          </Button>
          {debtor?.phone && (
            <WhatsAppButton
              debtorId={Number(debtorId)}
              selectedDate={selectedDate || undefined}
              hasPhone={!!debtor?.phone}
            />
          )}
        </div>

        {/* Debtor header */}
        <div className="flex items-center gap-4 mb-8 bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-white" />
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
              accountCount={accounts?.length || 0}
              totalDebt={selectedDate && filteredTotalDebt !== null ? filteredTotalDebt : (debtor?.total_debt || 0)}
              selectedDate={selectedDate || undefined}
              formatDateDisplay={formatDateDisplay}
              onEdit={handleEditClick}
            />
          )}
        </div>

        {/* Accounts list */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">Cuentas por Cobrar</h2>
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-auto bg-gray-800 border-gray-700 text-white"
                placeholder="Filtrar por fecha de vencimiento"
              />
              {selectedDate && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedDate('')}
                  className="border-gray-700 text-gray-300 hover:bg-gray-800"
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((account) => (
              <AccountCard key={account.account_receivable_id} account={account} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
