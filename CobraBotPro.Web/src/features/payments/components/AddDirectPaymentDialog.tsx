import { useContext } from 'react'
import { Dialog } from '../../../shared/components/ui/dialog'
import { DirectPaymentForm } from './DirectPaymentForm'
import { useAddDirectPayment } from '../hooks/useAddDirectPayment'
import { AlertContext } from '../../../app/providers/AlertProvider'
import type { AddDirectPaymentDto } from '../types'
import type { AccountReceivable } from '../../accounts-receivable/types'

interface AddDirectPaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  debtorId: number
  debtorName: string
  account: AccountReceivable
}

export function AddDirectPaymentDialog({
  open,
  onOpenChange,
  debtorId,
  debtorName,
  account,
}: AddDirectPaymentDialogProps) {
  const { mutateAsync, isPending } = useAddDirectPayment()
  const alertContext = useContext(AlertContext)

  const handleSubmit = async (data: AddDirectPaymentDto) => {
    try {
      const response = await mutateAsync(data)

      // Show success alert
      if (alertContext) {
        alertContext.showAlert({
          variant: 'success',
          title: 'Pago registrado exitosamente',
          description: `Se registró un pago de S/ ${data.amount.toFixed(2)} a ${debtorName}. Saldo restante: S/ ${response.remainingBalance.toFixed(2)}`,
        })
      }

      // Close dialog
      onOpenChange(false)
    } catch (error) {
      // Show error alert
      if (alertContext) {
        alertContext.showAlert({
          variant: 'destructive',
          title: 'Error al registrar el pago',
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
      title="Registrar Pago Directo"
      description={`Registra un pago para la cuenta de ${debtorName}`}
    >
      <DirectPaymentForm
        debtorId={debtorId}
        accountsReceivableId={account.account_receivable_id}
        currentBalance={account.balance}
        accountDescription={account.description}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isLoading={isPending}
      />
    </Dialog>
  )
}
