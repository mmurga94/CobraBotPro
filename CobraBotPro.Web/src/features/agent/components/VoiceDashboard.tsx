import { useAtomValue } from 'jotai'
import { dashboardStateAtom } from '../atoms'
import { WelcomeView } from './WelcomeView'
import { ProcessingView } from './ProcessingView'
import { VoiceButton } from './VoiceButton'
import { MessageView } from './MessageView/MessageView'
import { messageViewAtom } from './MessageView/atom'
import { UserProfile } from '../../auth/components/UserProfile'

export function VoiceDashboard() {
  const dashboardState = useAtomValue(dashboardStateAtom)
  const MessageViewState = useAtomValue(messageViewAtom)
  console.log(dashboardState)
  const renderDashboard = () => {

    switch (dashboardState.view) {
      case "mas-informacion":
        return <MessageView message={MessageViewState.message} speech={MessageViewState.speech} />

      case "welcome":
        return <WelcomeView />

      case "processing":
        return <ProcessingView />

      default:
        return <WelcomeView />
    }
  }

  return (
    <div className="h-screen bg-black flex flex-col">
      {/* User Profile Header */}
      <div className="p-4 bg-gray-900 border-b border-gray-800">
        <UserProfile />
      </div>

      <div className="flex-1 overflow-y-auto">
        {renderDashboard()}
      </div>

      <div className="h-[25vh] bg-gray-900 border-t border-gray-800 flex items-center justify-center flex-shrink-0">
        <VoiceButton />
      </div>
    </div>
  )
}