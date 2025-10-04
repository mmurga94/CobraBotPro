import { User, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent } from '../../../shared/components/ui/card'
import { Avatar, AvatarFallback } from '../../../shared/components/ui/avatar'
import type { Debtor } from '../types'

interface DebtorCardProps {
  debtor: Debtor
}

export function DebtorCard({ debtor }: DebtorCardProps) {
  const navigate = useNavigate()

  const initials = debtor.name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  const handleClick = () => {
    navigate(`/deudores/${debtor.debtor_id}`)
  }

  return (
    <Card
      className="bg-gray-800 border-gray-700 hover:border-blue-600 transition-colors cursor-pointer"
      onClick={handleClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Avatar className="w-12 h-12">
            <AvatarFallback className="bg-blue-600 text-white">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-white truncate">{debtor.name}</h3>
            <p className="text-sm font-semibold text-yellow-400 mt-1">
              Deuda: S/ {debtor.total_debt.toFixed(2)}
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-500 flex-shrink-0" />
        </div>
      </CardContent>
    </Card>
  )
}
