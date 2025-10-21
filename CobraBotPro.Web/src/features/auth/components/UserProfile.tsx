import { LogOut, User } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useAuth } from '../hooks/useAuth'

export const UserProfile = () => {
  const { user, signOut, loading } = useAuth()

  if (!user) return null

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Sign out error:', error)
    }
  }

  const displayName = user.user_metadata?.first_name 
    ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
    : user.email

  return (
    <div className="flex items-center gap-3 p-3 bg-gray-800 rounded-lg border border-gray-700">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="w-8 h-8 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
          <User className="w-4 h-4 text-black" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-medium text-white truncate">{displayName}</span>
          <span className="text-xs text-gray-400 truncate">{user.email}</span>
        </div>
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={handleSignOut}
        disabled={loading}
        className="flex items-center gap-1 flex-shrink-0 border-gray-600 text-gray-300 hover:text-white hover:bg-gray-700"
      >
        <LogOut className="w-3 h-3" />
        {loading ? 'Saliendo...' : 'Salir'}
      </Button>
    </div>
  )
}