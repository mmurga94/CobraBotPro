import { JotaiProvider } from './app/providers/JotaiProvider'
import { AuthProvider } from './app/providers/AuthProvider'
import { AppRouter } from './app/router/AppRouter'

function App() {
  return (
    <JotaiProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </JotaiProvider>
  )
}

export default App
