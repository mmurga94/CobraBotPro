import { useContext } from 'react'
import { Dialog } from '../../../shared/components/ui/dialog'
import { CreateDebtorForm } from './CreateDebtorForm'
import { useCreateDebtor } from '../hooks/useCreateDebtor'
import { AlertContext } from '../../../app/providers/AlertProvider'
import type { CreateDebtorDto } from '../types'

interface CreateDebtorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateDebtorDialog({
  open,
  onOpenChange,
}: CreateDebtorDialogProps) {
  const { mutateAsync, isPending } = useCreateDebtor()
  const alertContext = useContext(AlertContext)

  const handleSubmit = async (data: CreateDebtorDto) => {
    try {
      const newDebtor = await mutateAsync(data)

      // Show success alert
      if (alertContext) {
        alertContext.showAlert({
          variant: 'success',
          title: 'Deudor creado exitosamente',
          description: `Se creó el deudor "${newDebtor.name}"`,
        })
      }

      // Close dialog
      onOpenChange(false)
    } catch (error) {
      // Show error alert
      if (alertContext) {
        alertContext.showAlert({
          variant: 'destructive',
          title: 'Error al crear el deudor',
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
      title="Crear Nuevo Deudor"
      description="Registra un nuevo deudor en el sistema"
    >
      <CreateDebtorForm
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isLoading={isPending}
      />
    </Dialog>
  )
}
