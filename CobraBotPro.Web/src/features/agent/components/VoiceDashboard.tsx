import { useAtomValue } from 'jotai'
import { dashboardStateAtom } from '../atoms'
import { WelcomeView } from './WelcomeView'
import { ListeningView } from './ListeningView'
import { ProcessingView } from './ProcessingView'
import { VoiceButton } from './VoiceButton'
import { MessageView } from './MessageView/MessageView'
import { messageViewAtom } from './MessageView/atom'
import { canUseVoiceAtom, subscriptionStatusAtom, isLoadingSubscriptionAtom } from '../../subscription'
import { PaywallBanner } from '../../subscription'
import { Loader2 } from 'lucide-react'

export function VoiceDashboard() {
  const canUseVoice = useAtomValue(canUseVoiceAtom)
  const subscriptionStatus = useAtomValue(subscriptionStatusAtom)
  const isLoadingSubscription = useAtomValue(isLoadingSubscriptionAtom)
  const dashboardState = useAtomValue(dashboardStateAtom)
  const MessageViewState = useAtomValue(messageViewAtom)

  // Mostrar loader mientras se carga el estado de suscripción
  if (isLoadingSubscription) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Cargando...</p>
        </div>
      </div>
    )
  }

  // Si no puede usar voz Y NO hay un mensaje del bot siendo mostrado, mostrar paywall
  if (!canUseVoice && dashboardState.view !== "bot-message") {
    return <PaywallBanner />
  }

  const renderDashboard = () => {

    switch (dashboardState.view) {
      case "bot-message":
        return <MessageView message={MessageViewState.message} speech={MessageViewState.speech} isError={MessageViewState.isError} />

      case "welcome":
        return <WelcomeView />

      case "listening":
        return <ListeningView />

      case "processing":
        return <ProcessingView />

      default:
        return <WelcomeView />
    }
  }

  return (
    <div className="h-full bg-gradient-to-br from-gray-900 via-gray-800 to-black flex flex-col">
      <div className="flex-1 overflow-y-auto">
        {renderDashboard()}
      </div>

      <div className="h-[25vh] bg-gradient-to-t from-gray-900 to-gray-800/50 border-t border-gray-700 flex flex-col items-center justify-center flex-shrink-0">
        {/* Mostrar contador de mensajes para todos los usuarios */}
        {subscriptionStatus && (subscriptionStatus.remainingFreeMessages !== undefined) && (
          <div className="text-center mb-2">
            <p className="text-xs text-gray-400">
              {subscriptionStatus.isActive ? (
                <>
                  Mensajes de voz: <span className="text-yellow-400 font-semibold">{subscriptionStatus.remainingFreeMessages}/1000</span>
                </>
              ) : (
                <>
                  Mensajes de voz gratis: <span className="text-yellow-400 font-semibold">{subscriptionStatus.remainingFreeMessages}/15</span>
                </>
              )}
            </p>
          </div>
        )}
        <VoiceButton />
      </div>
    </div>
  )
}