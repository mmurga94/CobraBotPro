import { DollarSign, AlertCircle, Clock, CheckCircle, ChevronDown } from 'lucide-react'
import type { AccountReceivable, DashboardSummary } from '../types'
import { getAccountStatus } from '../types'

interface SummaryCardsProps {
  accounts: AccountReceivable[]
  isExpanded?: boolean
  onToggleExpanded?: (value: boolean) => void
}

export function SummaryCards({ accounts, isExpanded = true, onToggleExpanded }: SummaryCardsProps) {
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
    <div className="bg-gray-800 rounded-lg border border-gray-700 mb-6">
      <div
        className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-750 transition-colors rounded-t-lg"
        onClick={() => onToggleExpanded?.(!isExpanded)}
      >
        <h3 className="text-white font-semibold">Resumen</h3>
        <ChevronDown
          className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${
            isExpanded ? 'rotate-180' : ''
          }`}
        />
      </div>

      {isExpanded && (
        <div className="px-4 pb-4 pt-1" onClick={(e) => e.stopPropagation()}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {cards.map((card) => {
              const Icon = card.icon
              return (
                <div key={card.title} className="flex items-start gap-2">
                  <div className={`p-1.5 sm:p-2 rounded-lg ${card.bgColor} flex-shrink-0`}>
                    <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${card.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm text-gray-400 mb-1">{card.title}</p>
                    <p className={`text-base sm:text-xl font-bold ${card.color} truncate`}>
                      S/ {card.value.toFixed(2)}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
