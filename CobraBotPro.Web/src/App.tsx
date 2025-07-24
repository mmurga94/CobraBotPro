import { JotaiProvider } from './app/providers/JotaiProvider'
import { VoiceDashboard } from './features/agent/components/VoiceDashboard'

function App() {
  return (
    <JotaiProvider>
      <VoiceDashboard />
    </JotaiProvider>
  )
}

export default App
