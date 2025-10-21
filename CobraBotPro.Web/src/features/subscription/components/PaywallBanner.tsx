import { useState } from 'react'
import { useAtomValue } from 'jotai'
import { userAtom } from '../../auth'
import { Button } from '../../../shared/components/ui/button'
import { Card } from '../../../shared/components/ui/card'
import { subscriptionApi } from '../api/subscriptionApi'
import { subscriptionStatusAtom } from '../atoms/subscriptionAtom'
import { useAlert } from '../../../shared/hooks/useAlert'

export function PaywallBanner() {
  const user = useAtomValue(userAtom)
  const [isChecking, setIsChecking] = useState(false)
  const subscriptionStatus = useAtomValue(subscriptionStatusAtom)
  const alert = useAlert()

  const handleUpgrade = async () => {
    setIsChecking(true)

    try {
      // Verificar si ya tiene suscripción activa
      const status = await subscriptionApi.getStatus()

      if (status.isActive) {
        alert.show(
          'Suscripción Activa',
          'Ya tienes una suscripción activa. Ve a "Mi Suscripción" para administrarla.'
        )
        setIsChecking(false)
        return
      }
    } catch (error) {
      // Continuar con el checkout incluso si falla la verificación
    }

    setIsChecking(false)
    const checkoutUrl = import.meta.env.VITE_LEMONSQUEEZY_CHECKOUT_URL

    if (!checkoutUrl) {
      console.error('VITE_LEMONSQUEEZY_CHECKOUT_URL not configured')
      return
    }

    if (!user?.id) {
      console.error('User ID not available for checkout redirect')
      return
    }

    try {
      const checkoutUri = new URL(checkoutUrl)
      checkoutUri.searchParams.set('checkout[custom][user_id]', user.id)

      // Prefill email
      if (user.email) {
        checkoutUri.searchParams.set('checkout[email]', user.email)
      }

      // Prefill name (first name + last name)
      const firstName = user.user_metadata?.first_name || ''
      const lastName = user.user_metadata?.last_name || ''
      const fullName = `${firstName} ${lastName}`.trim()

      if (fullName) {
        checkoutUri.searchParams.set('checkout[name]', fullName)
      }

      window.location.href = checkoutUri.toString()
    } catch (error) {
      console.error('Invalid Lemon Squeezy checkout URL', error)
    }
  }

  const isPremiumUser = subscriptionStatus?.isActive ?? false

  return (
    <div className="h-full flex items-start justify-center pt-20 pb-6 px-6">
      <Card className="max-w-md w-full p-8 text-center border-2 border-gray-600 shadow-[0_0_50px_rgba(255,255,255,0.2),0_0_100px_rgba(255,255,255,0.15)]">
        <div className="text-center">
          <h2 className="text-3xl font-bold mb-2">
            {isPremiumUser ? 'Límite Mensual Alcanzado' : 'Contrata Premium'}
          </h2>
          <p className="text-gray-600 mb-6">
            {isPremiumUser
              ? 'Has usado todos tus 1000 mensajes de voz este mes. El límite se reseteará el próximo mes.'
              : subscriptionStatus?.remainingFreeMessages === 0
              ? 'Has usado todos tus 15 mensajes de voz gratis este mes'
              : 'Desbloquea todas las funciones premium'}
          </p>

          {!isPremiumUser && (
            <>
              <div className="mb-8">
                <div className="flex items-baseline justify-center mb-4">
                  <span className="text-5xl font-bold">$9</span>
                  <span className="text-gray-500 ml-2">/mes</span>
                </div>
                <p className="text-sm text-gray-500">Un café al día. Cobros ilimitados.</p>
              </div>

              <ul className="text-left space-y-3 mb-8">
                <li className="flex items-center">
                  <svg
                    className="w-5 h-5 text-green-500 mr-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="20 6 9 17 4 12" strokeWidth="2" />
                  </svg>
                  <span>1000 mensajes de voz al mes</span>
                </li>
                <li className="flex items-center">
                  <svg
                    className="w-5 h-5 text-green-500 mr-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="20 6 9 17 4 12" strokeWidth="2" />
                  </svg>
                  <span>Recordatorios WhatsApp ilimitados</span>
                </li>
                <li className="flex items-center">
                  <svg
                    className="w-5 h-5 text-green-500 mr-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="20 6 9 17 4 12" strokeWidth="2" />
                  </svg>
                  <span>Deudores y cuentas ilimitadas</span>
                </li>
                <li className="flex items-center">
                  <svg
                    className="w-5 h-5 text-green-500 mr-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="20 6 9 17 4 12" strokeWidth="2" />
                  </svg>
                  <span>Cancela cuando quieras</span>
                </li>
              </ul>

              <Button
                onClick={handleUpgrade}
                className="w-full text-lg py-6"
                disabled={isChecking}
              >
                {isChecking ? 'Verificando...' : 'Comenzar Ahora'}
              </Button>

              <p className="text-xs text-gray-500 mt-4">
                Sin contrato. Sin letra chica.
              </p>
            </>
          )}

          {isPremiumUser && (
            <div className="mb-8">
              <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 mb-6">
                <p className="text-sm text-gray-300">
                  Tu suscripción Premium está activa y continuarás disfrutando de todas las funciones.
                  El contador de mensajes de voz se reseteará automáticamente el próximo mes.
                </p>
              </div>
              <p className="text-xs text-gray-500">
                ¿Necesitas más mensajes? Contáctanos para planes empresariales.
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
