import { useContext } from 'react'
import { Dialog } from '../../../shared/components/ui/dialog'
import { CreateAccountReceivableForm } from './CreateAccountReceivableForm'
import { useCreateAccountsReceivable } from '../hooks/useCreateAccountsReceivable'
import { AlertContext } from '../../../app/providers/AlertProvider'
import type { CreateAccountsReceivableDto } from '../types'

interface CreateAccountReceivableDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  debtorId: number
  debtorName: string
}

export function CreateAccountReceivableDialog({
  open,
  onOpenChange,
  debtorId,
  debtorName,
}: CreateAccountReceivableDialogProps) {
  const { mutateAsync, isPending } = useCreateAccountsReceivable()
  const alertContext = useContext(AlertContext)

  const handleSubmit = async (data: CreateAccountsReceivableDto) => {
    try {
      await mutateAsync(data)

      // Show success alert
      if (alertContext) {
        alertContext.showAlert({
          variant: 'success',
          title: 'Deuda creada exitosamente',
          description: `Se agregó una nueva deuda de $${data.amount.toFixed(2)} a ${debtorName}`,
        })
      }

      // Close dialog
      onOpenChange(false)
    } catch (error) {
      // Show error alert
      if (alertContext) {
        alertContext.showAlert({
          variant: 'destructive',
          title: 'Error al crear la deuda',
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
      title="Agregar Nueva Deuda"
      description={`Registra una nueva cuenta por cobrar para ${debtorName}`}
    >
      <CreateAccountReceivableForm
        debtorId={debtorId}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isLoading={isPending}
      />
    </Dialog>
  )
}
