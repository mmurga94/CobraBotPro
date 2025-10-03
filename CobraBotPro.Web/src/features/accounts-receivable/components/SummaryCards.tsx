import { DollarSign, AlertCircle, Clock, CheckCircle } from 'lucide-react'
import { Card, CardContent } from '../../../shared/components/ui/card'
import type { AccountReceivable, DashboardSummary } from '../types'
import { getAccountStatus } from '../types'

interface SummaryCardsProps {
  accounts: AccountReceivable[]
}

export function SummaryCards({ accounts }: SummaryCardsProps) {
  const summary: DashboardSummary = accounts.reduce(
    (acc, account) => {
      const status = getAccountStatus(account)

      switch (status) {
        case 'paid':
          acc.paid += account.amount
          break
        case 'overdue':
          acc.overdue += account.balance
          acc.totalReceivable += account.balance
          break
        case 'due-soon':
          acc.dueSoon += account.balance
          acc.totalReceivable += account.balance
          break
        case 'current':
          acc.totalReceivable += account.balance
          break
      }

      return acc
    },
    { totalReceivable: 0, overdue: 0, dueSoon: 0, paid: 0 } as DashboardSummary
  )

  const cards = [
    {
      title: 'Total por Cobrar',
      value: summary.totalReceivable,
      icon: DollarSign,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      title: 'Vencidas',
      value: summary.overdue,
      icon: AlertCircle,
      color: 'text-red-500',
      bgColor: 'bg-red-500/10',
    },
    {
      title: 'Por Vencer',
      value: summary.dueSoon,
      icon: Clock,
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
    },
    {
      title: 'Pagadas',
      value: summary.paid,
      icon: CheckCircle,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <Card key={card.title} className="bg-gray-800 border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-400">{card.title}</p>
                <div className={`p-2 rounded-lg ${card.bgColor}`}>
                  <Icon className={`w-5 h-5 ${card.color}`} />
                </div>
              </div>
              <p className={`text-2xl font-bold ${card.color}`}>
                S/ {card.value.toFixed(2)}
              </p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
