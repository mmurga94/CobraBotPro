import { useAtomValue } from 'jotai'
import { dashboardStateAtom } from '../atoms'
import { WelcomeView } from './WelcomeView'
import { ProcessingView } from './ProcessingView'
import { PersonDebtsView } from './PersonDebtsView'
import { SummaryView } from './SummaryView'
import { VoiceButton } from './VoiceButton'
import { DebtRegistrationCard } from '../../debtors/components/DebtRegistrationCard'
import { MessageView } from './MessageView/MessageView'
import { messageViewAtom } from './MessageView/atom'

export function VoiceDashboard() {
  const dashboardState = useAtomValue(dashboardStateAtom)
  const MessageViewState = useAtomValue(messageViewAtom)

  const renderDashboard = () => {
    console.log(dashboardState)
    switch (dashboardState.view) {
      case "mas-informacion":
        return <MessageView message={MessageViewState.message} />

      case "welcome":
        return <WelcomeView />

      case "processing":
        return <ProcessingView />

      case "register":
        return (
          <DebtRegistrationCard
            name={dashboardState.data?.name ?? ""}
            amount={dashboardState.data?.amount}
            description={dashboardState.data?.description ?? ""}
          />
        )

      case "person_debts":
        return <PersonDebtsView />

      case "summary":
        return <SummaryView />

      default:
        return <WelcomeView />
    }
  }

  return (
    <div className="h-screen bg-black flex flex-col">
      <div className="flex-1 overflow-y-auto">
        {renderDashboard()}
      </div>

      <div className="h-[25vh] bg-gray-900 border-t border-gray-800 flex items-center justify-center flex-shrink-0">
        <VoiceButton />
      </div>
    </div>
  )
}