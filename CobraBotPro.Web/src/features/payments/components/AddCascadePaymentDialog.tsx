import { useContext } from 'react'
import { Dialog } from '../../../shared/components/ui/dialog'
import { CascadePaymentForm } from './CascadePaymentForm'
import { useAddCascadePayment } from '../hooks/useAddCascadePayment'
import { AlertContext } from '../../../app/providers/AlertProvider'
import type { AddCascadePaymentDto } from '../types'

interface AddCascadePaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  debtorId: number
  debtorName: string
  totalUnpaidDebt: number
}

export function AddCascadePaymentDialog({
  open,
  onOpenChange,
  debtorId,
  debtorName,
  totalUnpaidDebt,
}: AddCascadePaymentDialogProps) {
  const { mutateAsync, isPending } = useAddCascadePayment()
  const alertContext = useContext(AlertContext)

  const handleSubmit = async (data: AddCascadePaymentDto) => {
    try {
      const response = await mutateAsync(data)

      // Build detailed breakdown message
      const applicationsCount = response.applications.length

      let detailsMessage = `Se aplicó S/ ${response.totalAmount.toFixed(2)} a ${applicationsCount} cuenta${applicationsCount === 1 ? '' : 's'}:\n\n`

      response.applications.forEach((app, index) => {
        const status = app.remainingBalance === 0
          ? '(pagada completamente)'
          : `(saldo restante: S/ ${app.remainingBalance.toFixed(2)})`

        detailsMessage += `${index + 1}. ${app.accountDescription}\n`
        detailsMessage += `   Aplicado: S/ ${app.amountApplied.toFixed(2)} ${status}\n`
        if (index < response.applications.length - 1) {
          detailsMessage += '\n'
        }
      })

      // Show success alert with detailed breakdown
      if (alertContext) {
        alertContext.showAlert({
          variant: 'success',
          title: 'Pago en cascada registrado exitosamente',
          description: detailsMessage,
        })
      }

      // Close dialog
      onOpenChange(false)
    } catch (error) {
      // Show error alert
      if (alertContext) {
        alertContext.showAlert({
          variant: 'destructive',
          title: 'Error al registrar el pago en cascada',
          description: error instanceof Error ? error.message : 'Ocurrió un error inesperado',
        })
      }
    }
  }

  const handleCancel = () => {
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Pago en Cascada"
      description={`Registra un pago que se distribuirá automáticamente entre las deudas de ${debtorName}`}
    >
      <CascadePaymentForm
        debtorId={debtorId}
        totalUnpaidDebt={totalUnpaidDebt}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isLoading={isPending}
      />
    </Dialog>
  )
}
