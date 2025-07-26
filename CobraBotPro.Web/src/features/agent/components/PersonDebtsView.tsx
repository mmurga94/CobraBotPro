import { DollarSign } from "lucide-react"
import { useAtomValue } from 'jotai'
import { Card, CardContent } from "../../../shared/components/ui/card"
import { Avatar, AvatarFallback } from "../../../shared/components/ui/avatar"
import { dashboardStateAtom } from '../atoms'
import type { PersonDebtsData, MockDebtor } from '../types'

export function PersonDebtsView() {
  const dashboardState = useAtomValue(dashboardStateAtom)
  const data = dashboardState.data as PersonDebtsData

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString("es-PE", {
      day: "numeric",
      month: "short",
    })
  }

  if (!data) {
    return null
  }

  return (
    <div className="p-4 h-full">
      <div className="max-w-md mx-auto">
        <div className="flex items-center space-x-3 mb-4 sticky top-0 bg-black pb-2">
          <Avatar className="w-12 h-12">
            <AvatarFallback className="bg-yellow-400 text-black">
              {data.name?.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-white">{data.name}</h2>
            <p className="text-sm text-gray-400">
              {data.debts?.length} deuda{data.debts?.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-yellow-400">{data.total}</p>
            <p className="text-xs text-gray-400">soles</p>
          </div>
        </div>

        <div className="space-y-3">
          {data.debts?.map((debt: MockDebtor) => (
            <Card key={debt.id} className="bg-gray-800/50 border-gray-700 hover:bg-gray-800/70 transition-all">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-yellow-400/20 rounded-full flex items-center justify-center">
                      <DollarSign className="w-4 h-4 text-yellow-400" />
                    </div>
                    <div>
                      <h3 className="font-medium text-white">{debt.description}</h3>
                      <p className="text-xs text-gray-400">{formatDate(debt.timestamp)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-white">{debt.amount}</p>
                    <p className="text-xs text-gray-400">soles</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}