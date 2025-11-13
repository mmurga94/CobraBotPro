import { useState } from 'react'
import { Loader2, AlertCircle, Receipt, Droplets } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { PaymentCard } from './PaymentCard'
import { AddCascadePaymentDialog } from './AddCascadePaymentDialog'
import { usePaymentsByDebtor } from '../hooks/usePaymentsByDebtor'

interface DebtorPaymentsListProps {
  debtorId: number
  debtorName: string
  totalUnpaidDebt: number
}

export function DebtorPaymentsList({ debtorId, debtorName, totalUnpaidDebt }: DebtorPaymentsListProps) {
  const [isCascadePaymentDialogOpen, setIsCascadePaymentDialogOpen] = useState(false)
  const { data, isLoading, isError, error } = usePaymentsByDebtor(debtorId)

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-gray-400">Cargando pagos...</p>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-12 bg-gray-800 rounded-lg border border-gray-700">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
        <h3 className="text-lg font-bold text-white mb-2">Error al cargar pagos</h3>
        <p className="text-gray-400">{error?.message || 'Ocurrió un error desconocido'}</p>
      </div>
    )
  }

  if (!data || data.payments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 bg-gray-800 rounded-lg border border-gray-700">
        <Receipt className="w-16 h-16 text-gray-600 mb-4" />
        <h3 className="text-lg font-bold text-white mb-2">Sin pagos registrados</h3>
        <p className="text-gray-400">Este deudor aún no tiene pagos registrados</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-semibold text-white">
            Historial de Pagos
          </h2>
          <div className="text-sm text-gray-400">
            {data.payments.length} {data.payments.length === 1 ? 'pago' : 'pagos'} registrado{data.payments.length === 1 ? '' : 's'}
          </div>
        </div>
        <Button
          onClick={() => setIsCascadePaymentDialogOpen(true)}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Droplets className="w-4 h-4 mr-2" />
          Pago en Cascada
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.payments.map((payment) => (
          <PaymentCard key={payment.paymentId} payment={payment} />
        ))}
      </div>

      {/* Cascade Payment Dialog */}
      <AddCascadePaymentDialog
        open={isCascadePaymentDialogOpen}
        onOpenChange={setIsCascadePaymentDialogOpen}
        debtorId={debtorId}
        debtorName={debtorName}
        totalUnpaidDebt={totalUnpaidDebt}
      />
    </div>
  )
}
