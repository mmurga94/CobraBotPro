import { useAtomValue } from 'jotai'
import { userAtom } from '../../auth'
import { Button } from '../../../shared/components/ui/button'
import { Card } from '../../../shared/components/ui/card'

export function PaywallBanner() {
  const user = useAtomValue(userAtom)

  const handleUpgrade = () => {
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

      window.location.href = checkoutUri.toString()
    } catch (error) {
      console.error('Invalid Lemon Squeezy checkout URL', error)
    }
  }

  return (
    <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <Card className="max-w-md w-full p-8 text-center">
        <div className="text-center">
          <h2 className="text-3xl font-bold mb-2">Contrata Premium</h2>
          <p className="text-gray-600 mb-6">
            Desbloquea todas las funciones premium
          </p>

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
              <span>Asistente de voz ilimitado</span>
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

          <Button onClick={handleUpgrade} className="w-full text-lg py-6">
            Comenzar Ahora
          </Button>

          <p className="text-xs text-gray-500 mt-4">
            Sin contrato. Sin letra chica.
          </p>
        </div>
        </Card>
      </div>
  )
}
