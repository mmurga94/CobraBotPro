import { DollarSign, User } from "lucide-react"
import { useAtomValue } from 'jotai'
import { Card, CardContent, CardHeader, CardTitle } from "../../../shared/components/ui/card"
import { Avatar, AvatarFallback } from "../../../shared/components/ui/avatar"
import { Badge } from "../../../shared/components/ui/badge"
import { dashboardStateAtom } from '../atoms'
import type { SummaryData, MockDebtor, DebtorSummary } from '../types'

export function SummaryView() {
  const dashboardState = useAtomValue(dashboardStateAtom)
  const data = dashboardState.data as SummaryData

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
        <div className="text-center mb-4">
          <h2 className="text-xl font-bold text-white">Resumen</h2>
          <p className="text-yellow-400 text-sm">Vista general de deudas</p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <Card className="bg-gray-800/50 border-gray-700">
            <CardContent className="p-3 text-center">
              <DollarSign className="w-6 h-6 text-yellow-400 mx-auto mb-1" />
              <p className="text-xl font-bold text-white">{data.totalAmount}</p>
              <p className="text-xs text-gray-400">Total soles</p>
            </CardContent>
          </Card>

          <Card className="bg-gray-800/50 border-gray-700">
            <CardContent className="p-3 text-center">
              <User className="w-6 h-6 text-yellow-400 mx-auto mb-1" />
              <p className="text-xl font-bold text-white">{data.totalDebtors}</p>
              <p className="text-xs text-gray-400">Deudores</p>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-4 bg-gray-800/50 border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-white">Por Deudor</CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <div className="space-y-3">
              {data.debtorSummary?.map((debtor: DebtorSummary) => (
                <div key={debtor.name} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="bg-gray-700 text-white text-xs">
                        {debtor.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium text-white">{debtor.name}</p>
                      <p className="text-xs text-gray-400">{debtor.count} deuda(s)</p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-yellow-400">{debtor.total} soles</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-800/50 border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-white">Recientes</CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <div className="space-y-2">
              {data.recentDebts?.slice(0, 4).map((debt: MockDebtor) => (
                <div key={debt.id} className="flex items-center justify-between py-1">
                  <div>
                    <p className="text-sm font-medium text-white">
                      {debt.name} - {debt.description}
                    </p>
                    <p className="text-xs text-gray-400">{formatDate(debt.timestamp)}</p>
                  </div>
                  <Badge variant="secondary" className="text-xs bg-gray-700 text-gray-300">
                    {debt.amount}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}