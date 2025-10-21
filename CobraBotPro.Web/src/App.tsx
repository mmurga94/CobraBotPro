import { JotaiProvider } from './app/providers/JotaiProvider'
import { AuthProvider } from './app/providers/AuthProvider'
import { QueryProvider } from './app/providers/QueryProvider'
import { AlertProvider } from './app/providers/AlertProvider'
import { SubscriptionProvider } from './features/subscription/providers/SubscriptionProvider'
import { AppRouter } from './app/router/AppRouter'

function App() {
  return (
    <QueryProvider>
      <JotaiProvider>
        <AlertProvider>
          <AuthProvider>
            <SubscriptionProvider>
              <AppRouter />
            </SubscriptionProvider>
          </AuthProvider>
        </AlertProvider>
      </JotaiProvider>
    </QueryProvider>
  )
}

export default App
