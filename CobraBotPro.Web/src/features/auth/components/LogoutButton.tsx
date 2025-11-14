import { LogOut } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useAuth } from '../hooks/useAuth'

export const LogoutButton = () => {
  const { signOut, loading } = useAuth()

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Sign out error:', error)
    }
  }

  return (
    <Button
      variant="outline"
      onClick={handleSignOut}
      disabled={loading}
      className="w-full flex items-center justify-center gap-2 border-gray-600 text-gray-300 hover:text-white hover:bg-gray-700"
    >
      <LogOut className="w-4 h-4" />
      {loading ? 'Saliendo...' : 'Salir'}
    </Button>
  )
}
