import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { AlertDialog } from '../../../shared/components/ui/alert-dialog'
import { useWhatsAppMessage } from '../hooks/useWhatsAppMessage'

interface WhatsAppButtonProps {
  debtorId: number
  selectedDate?: string
  hasPhone: boolean
}

export function WhatsAppButton({ debtorId, selectedDate, hasPhone }: WhatsAppButtonProps) {
  const { refetch, isLoading } = useWhatsAppMessage(debtorId, selectedDate)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)

  const sendWhatsApp = async () => {
    const result = await refetch()
    if (result.data?.whatsapp_url) {
      window.open(result.data.whatsapp_url, '_blank')
    }
  }

  const handleClick = () => {
    if (!selectedDate || selectedDate.trim() === '') {
      setShowConfirmDialog(true)
    } else {
      sendWhatsApp()
    }
  }

  if (!hasPhone) return null

  return (
    <>
      <Button
        variant="outline"
        onClick={handleClick}
        disabled={isLoading}
        className="bg-gray-800/90 border-green-600 text-green-400 hover:border-green-500 shadow-lg"
      >
        <MessageCircle className="w-4 h-4 mr-2" />
        {isLoading ? 'Cargando...' : 'WhatsApp'}
      </Button>

      <AlertDialog
        open={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        title="Sin fecha de vencimiento"
        description="No has seleccionado una fecha de vencimiento. ¿Deseas enviar el mensaje de WhatsApp con todas las deudas pendientes?"
        confirmText="Sí, enviar todas"
        cancelText="No, regresar"
        onConfirm={sendWhatsApp}
        showCancel={true}
        variant="warning"
      />
    </>
  )
}
