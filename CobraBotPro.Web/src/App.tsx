import { JotaiProvider } from './app/providers/JotaiProvider'
import { AuthProvider } from './app/providers/AuthProvider'
import { QueryProvider } from './app/providers/QueryProvider'
import { AppRouter } from './app/router/AppRouter'

function App() {
  return (
    <QueryProvider>
      <JotaiProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </JotaiProvider>
    </QueryProvider>
  )
}

export default App
