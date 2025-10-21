import { useAtomValue } from 'jotai'
import { dashboardStateAtom } from '../atoms'
import { WelcomeView } from './WelcomeView'
import { ProcessingView } from './ProcessingView'
import { VoiceButton } from './VoiceButton'
import { MessageView } from './MessageView/MessageView'
import { messageViewAtom } from './MessageView/atom'
import { isPremiumAtom } from '../../subscription'
import { PaywallBanner } from '../../subscription'

export function VoiceDashboard() {
  const isPremium = useAtomValue(isPremiumAtom)
  const dashboardState = useAtomValue(dashboardStateAtom)
  const MessageViewState = useAtomValue(messageViewAtom)

  if (!isPremium) {
    return <PaywallBanner />
  }

  const renderDashboard = () => {

    switch (dashboardState.view) {
      case "bot-message":
        return <MessageView message={MessageViewState.message} speech={MessageViewState.speech} isError={MessageViewState.isError} />

      case "welcome":
        return <WelcomeView />

      case "processing":
        return <ProcessingView />

      default:
        return <WelcomeView />
    }
  }

  return (
    <div className="h-full bg-black flex flex-col">
      <div className="flex-1 overflow-y-auto">
        {renderDashboard()}
      </div>

      <div className="h-[25vh] bg-gray-900 border-t border-gray-800 flex items-center justify-center flex-shrink-0">
        <VoiceButton />
      </div>
    </div>
  )
}