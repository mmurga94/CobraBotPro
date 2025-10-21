import { useState } from 'react'
import { useAtomValue } from 'jotai'
import { subscriptionStatusAtom } from '../atoms/subscriptionAtom'
import { subscriptionApi } from '../api/subscriptionApi'
import { Card } from '../../../shared/components/ui/card'
import { Button } from '../../../shared/components/ui/button'
import { Badge } from '../../../shared/components/ui/badge'
import { PaywallBanner } from './PaywallBanner'
import { useAlert } from '../../../shared/hooks/useAlert'

export function SubscriptionManagementCard() {
  const subscriptionStatus = useAtomValue(subscriptionStatusAtom)
  const [isCancelling, setIsCancelling] = useState(false)
  const [isResuming, setIsResuming] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const alert = useAlert()

  const handleCancelSubscription = async () => {
    const confirmed = await alert.confirm({
      title: '¿Cancelar Suscripción?',
      description: 'Mantendrás acceso premium hasta el final del periodo actual.',
      variant: 'destructive',
      confirmText: 'Sí, cancelar',
      cancelText: 'No, mantener'
    })

    if (!confirmed) return

    setIsCancelling(true)
    setMessage(null)

    try {
      const response = await subscriptionApi.cancel()

      if (response.success) {
        setMessage({ type: 'success', text: response.message })
        // Reload después de 2 segundos para que vea el mensaje
        setTimeout(() => window.location.reload(), 2000)
      } else {
        setMessage({ type: 'error', text: response.message })
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Error al procesar tu solicitud. Por favor intenta nuevamente.'
      })
      console.error('Error cancelling subscription:', error)
    } finally {
      setIsCancelling(false)
    }
  }

  const handleResumeSubscription = async () => {
    const confirmed = await alert.confirm({
      title: '¿Reactivar Suscripción?',
      description: 'Continuará automáticamente en tu próxima fecha de renovación.',
      variant: 'default',
      confirmText: 'Sí, reactivar',
      cancelText: 'Cancelar'
    })

    if (!confirmed) return

    setIsResuming(true)
    setMessage(null)

    try {
      const response = await subscriptionApi.resume()

      if (response.success) {
        setMessage({ type: 'success', text: response.message })
        // Reload después de 2 segundos para que vea el mensaje
        setTimeout(() => window.location.reload(), 2000)
      } else {
        setMessage({ type: 'error', text: response.message })
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Error al procesar tu solicitud. Por favor intenta nuevamente.'
      })
      console.error('Error resuming subscription:', error)
    } finally {
      setIsResuming(false)
    }
  }

  if (!subscriptionStatus) {
    return null
  }

  const { isActive, currentPeriodEnd, status, canPerformAction, remainingWaitSeconds } = subscriptionStatus

  // Si el usuario nunca ha tenido suscripción, mostrar solo PaywallBanner
  if (status === 'None') {
    return <PaywallBanner />
  }

  const formatWaitTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getStatusBadge = () => {
    switch (status) {
      case 'Active':
        return <Badge className="bg-green-500">Activa</Badge>
      case 'Cancelled':
        return <Badge className="bg-orange-500">Cancelada</Badge>
      case 'PastDue':
        return <Badge className="bg-yellow-500">Pago Vencido</Badge>
      case 'Expired':
        return <Badge className="bg-red-500">Expirada</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold mb-2">Gestión de Suscripción</h2>
          <p className="text-gray-600">
            Administra tu plan premium de CobraBotPro
          </p>
        </div>

        <div className="border-t pt-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Estado:</span>
            {getStatusBadge()}
          </div>

          {currentPeriodEnd && (
            <div className="flex justify-between items-center">
              <span className="text-gray-600">
                {status === 'Cancelled' ? 'Activa hasta:' : 'Próxima renovación:'}
              </span>
              <span className="font-semibold">{formatDate(currentPeriodEnd)}</span>
            </div>
          )}

          <div className="flex justify-between items-center">
            <span className="text-gray-600">Plan:</span>
            <span className="font-semibold">Premium - $9/mes</span>
          </div>
        </div>

        {message && (
          <div
            className={`p-3 rounded-md ${
              message.type === 'success'
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {message.text}
          </div>
        )}

        {isActive && status !== 'Cancelled' && (
          <div className="border-t pt-4">
            <Button
              onClick={handleCancelSubscription}
              disabled={isCancelling || !canPerformAction}
              variant="outline"
              className="w-full border-red-300 text-red-600 hover:bg-red-50"
            >
              Cancelar Suscripción
            </Button>

            {!canPerformAction && remainingWaitSeconds > 0 && (
              <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-md">
                <p className="text-sm text-orange-800 text-center">
                  Procesando tu última acción. Podrás realizar otra en {formatWaitTime(remainingWaitSeconds)}
                </p>
              </div>
            )}

            {canPerformAction && (
              <p className="text-xs text-gray-500 mt-2 text-center">
                Podrás usar el servicio hasta el final del periodo pagado
              </p>
            )}
          </div>
        )}

        {status === 'Cancelled' && (
          <div className="border-t pt-4">
            {currentPeriodEnd && new Date(currentPeriodEnd) > new Date() ? (
              // Still in grace period - can resume
              <div className="bg-orange-50 p-4 rounded-md space-y-3">
                <p className="text-sm text-orange-800">
                  Tu suscripción ha sido cancelada. Mantendrás acceso premium hasta{' '}
                  <strong>{formatDate(currentPeriodEnd)}</strong>.
                </p>
                <Button
                  onClick={handleResumeSubscription}
                  disabled={isResuming || !canPerformAction}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  Reactivar Suscripción
                </Button>

                {!canPerformAction && remainingWaitSeconds > 0 && (
                  <div className="p-3 bg-orange-100 border border-orange-300 rounded-md">
                    <p className="text-xs text-orange-900 text-center">
                      Procesando tu última acción. Podrás realizar otra en {formatWaitTime(remainingWaitSeconds)}
                    </p>
                  </div>
                )}

                {canPerformAction && (
                  <p className="text-xs text-gray-600 text-center">
                    No se te cobrará hasta {formatDate(currentPeriodEnd)}
                  </p>
                )}
              </div>
            ) : (
              // Grace period expired - need new subscription
              <PaywallBanner />
            )}
          </div>
        )}

        {!isActive && status !== 'Cancelled' && (
          <div className="border-t pt-4">
            <PaywallBanner />
          </div>
        )}
      </div>
    </Card>
  )
}
