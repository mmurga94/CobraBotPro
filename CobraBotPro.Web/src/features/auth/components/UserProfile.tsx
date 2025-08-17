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
    <div className="flex items-center gap-3 p-4 bg-white rounded-lg border shadow-sm">
      <div className="flex items-center gap-2 flex-1">
        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
          <User className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-medium text-gray-900">{displayName}</span>
          <span className="text-xs text-gray-500">{user.email}</span>
        </div>
      </div>
      
      <Button
        variant="outline"
        size="sm"
        onClick={handleSignOut}
        disabled={loading}
        className="flex items-center gap-1"
      >
        <LogOut className="w-3 h-3" />
        {loading ? 'Saliendo...' : 'Salir'}
      </Button>
    </div>
  )
}