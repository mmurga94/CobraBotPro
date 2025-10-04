import { MessageCircle } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useWhatsAppMessage } from '../hooks/useWhatsAppMessage'

interface WhatsAppButtonProps {
  debtorId: number
  selectedDate?: string
  hasPhone: boolean
}

export function WhatsAppButton({ debtorId, selectedDate, hasPhone }: WhatsAppButtonProps) {
  const { refetch, isLoading } = useWhatsAppMessage(debtorId, selectedDate)

  const handleClick = async () => {
    const result = await refetch()
    if (result.data?.whatsapp_url) {
      window.open(result.data.whatsapp_url, '_blank')
    }
  }

  if (!hasPhone) return null

  return (
    <Button
      onClick={handleClick}
      disabled={isLoading}
      className="bg-green-600 hover:bg-green-700 text-white"
    >
      <MessageCircle className="w-4 h-4 mr-2" />
      {isLoading ? 'Cargando...' : 'WhatsApp'}
    </Button>
  )
}
