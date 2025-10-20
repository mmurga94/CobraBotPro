import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSetAtom } from 'jotai'
import { Card } from '../../../shared/components/ui/card'
import { subscriptionApi } from '../api/subscriptionApi'
import { subscriptionStatusAtom } from '../atoms/subscriptionAtom'

export function SubscriptionSuccessPage() {
  const navigate = useNavigate()
  const setSubscriptionStatus = useSetAtom(subscriptionStatusAtom)
  const [dots, setDots] = useState('.')

  useEffect(() => {
    // Animate loading dots
    const dotsInterval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '.' : prev + '.'))
    }, 500)

    // Poll subscription status every 2 seconds
    const pollInterval = setInterval(async () => {
      try {
        const status = await subscriptionApi.getStatus()
        setSubscriptionStatus(status)

        if (status.isActive) {
          clearInterval(pollInterval)
          clearInterval(dotsInterval)
          navigate('/agent')
        }
      } catch (error) {
        console.error('Error polling subscription status:', error)
      }
    }, 2000)

    // Initial check
    subscriptionApi.getStatus().then((status) => {
      setSubscriptionStatus(status)
      if (status.isActive) {
        clearInterval(pollInterval)
        clearInterval(dotsInterval)
        navigate('/agent')
      }
    })

    return () => {
      clearInterval(pollInterval)
      clearInterval(dotsInterval)
    }
  }, [navigate, setSubscriptionStatus])

  return (
    <div className="h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-cyan-50">
      <Card className="max-w-md w-full p-8 text-center">
        <div className="mb-6">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center animate-pulse">
            <svg
              className="w-10 h-10 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-3">Pago Confirmado</h2>
          <p className="text-gray-600 mb-2">
            Activando tu suscripción{dots}
          </p>
          <p className="text-sm text-gray-500">
            Esto puede tomar unos segundos
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            Estamos procesando tu pago con Lemon Squeezy. Serás redirigido
            automáticamente cuando tu suscripción esté activa.
          </p>
        </div>
      </Card>
    </div>
  )
}
