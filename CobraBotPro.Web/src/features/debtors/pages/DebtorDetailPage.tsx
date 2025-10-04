import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, User, Loader2, AlertCircle, DollarSign } from 'lucide-react'
import { useAccountsByDebtor } from '../../accounts-receivable/hooks/useAccountsByDebtor'
import { AccountCard } from '../../accounts-receivable/components/AccountCard'
import { useDebtors } from '../hooks/useDebtors'
import { Button } from '../../../shared/components/ui/button'

export function DebtorDetailPage() {
  const { debtorId } = useParams<{ debtorId: string }>()
  const navigate = useNavigate()
  const { data: debtors } = useDebtors()
  const { data: accounts, isLoading, isError, error } = useAccountsByDebtor(Number(debtorId))

  const debtor = debtors?.find(d => d.debtor_id === Number(debtorId))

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
        {/* Back button */}
        <Button
          variant="outline"
          onClick={() => navigate('/deudores')}
          className="mb-6 border-gray-700 text-gray-300 hover:bg-gray-800"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver
        </Button>

        {/* Debtor header */}
        <div className="flex items-center gap-4 mb-8 bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">{debtor?.name || `Deudor #${debtorId}`}</h1>
            <p className="text-gray-400">
              {accounts.length} {accounts.length === 1 ? 'cuenta' : 'cuentas'} •
              Deuda total: S/ {debtor?.total_debt.toFixed(2) || '0.00'}
            </p>
          </div>
        </div>

        {/* Accounts list */}
        <div>
          <h2 className="text-xl font-semibold text-white mb-4">Cuentas por Cobrar</h2>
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
