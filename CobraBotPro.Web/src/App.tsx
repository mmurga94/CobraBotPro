import { JotaiProvider } from './app/providers/JotaiProvider'
import { AuthProvider } from './app/providers/AuthProvider'
import { QueryProvider } from './app/providers/QueryProvider'
import { SubscriptionProvider } from './features/subscription/providers/SubscriptionProvider'
import { AppRouter } from './app/router/AppRouter'

function App() {
  return (
    <QueryProvider>
      <JotaiProvider>
        <AuthProvider>
          <SubscriptionProvider>
            <AppRouter />
          </SubscriptionProvider>
        </AuthProvider>
      </JotaiProvider>
    </QueryProvider>
  )
}

export default App
