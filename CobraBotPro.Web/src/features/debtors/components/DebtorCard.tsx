import { User } from 'lucide-react'
import { Card, CardContent } from '../../../shared/components/ui/card'
import { Avatar, AvatarFallback } from '../../../shared/components/ui/avatar'
import type { Debtor } from '../types'

interface DebtorCardProps {
  debtor: Debtor
}

export function DebtorCard({ debtor }: DebtorCardProps) {
  const initials = debtor.name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <Card className="bg-gray-800 border-gray-700 hover:border-gray-600 transition-colors">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Avatar className="w-12 h-12">
            <AvatarFallback className="bg-blue-600 text-white">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-white truncate">{debtor.name}</h3>
            <p className="text-sm text-gray-400">ID: {debtor.debtor_id}</p>
          </div>
          <User className="w-5 h-5 text-gray-500 flex-shrink-0" />
        </div>
      </CardContent>
    </Card>
  )
}
