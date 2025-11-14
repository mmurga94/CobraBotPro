import { User } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export const UserInfo = () => {
  const { user } = useAuth()

  if (!user) return null

  const displayName = user.user_metadata?.first_name
    ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
    : user.email

  return (
    <div className="flex items-center gap-2 p-3 bg-gray-800 rounded-lg border border-gray-700">
      <div className="w-8 h-8 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
        <User className="w-4 h-4 text-black" />
      </div>
      <div className="flex flex-col min-w-0">
        <span className="text-sm font-medium text-white truncate">{displayName}</span>
        <span className="text-xs text-gray-400 truncate">{user.email}</span>
      </div>
    </div>
  )
}
