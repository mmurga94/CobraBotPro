import { useAtomValue } from 'jotai'
import { dashboardStateAtom } from '../atoms'
import { WelcomeView } from './WelcomeView'
import { ProcessingView } from './ProcessingView'
import { VoiceButton } from './VoiceButton'
import { DebtRegistrationCard } from '../../debtors/components/DebtRegistrationCard'

export function VoiceDashboard() {
  const dashboardState = useAtomValue(dashboardStateAtom)

  const renderDashboard = () => {
    console.log(dashboardState)
    switch (dashboardState.view) {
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