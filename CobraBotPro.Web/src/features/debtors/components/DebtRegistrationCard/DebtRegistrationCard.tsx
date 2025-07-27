import { DollarSign } from "lucide-react"
import { Card, CardContent } from "../../../../shared/components/ui/card"
import { Avatar, AvatarFallback } from "../../../../shared/components/ui/avatar"

interface DebtRegistrationCardProps {
  name: string
  amount?: number
  description: string
}

export function DebtRegistrationCard({ name, amount, description }: DebtRegistrationCardProps) {
  return (
    <div className="p-4 flex items-center justify-center h-full">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <DollarSign className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-bold text-white">¡Registrado!</h2>
        </div>

        <Card className="border-green-500/30 bg-gray-800/50 backdrop-blur">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3 mb-4">
              <Avatar className="w-12 h-12">
                <AvatarFallback className="bg-green-500 text-white">
                  {name?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-bold text-white">{name}</h3>
                <p className="text-sm text-gray-300">{description}</p>
              </div>
            </div>

            <div className="text-center py-3 border-t border-green-500/30">
              <p className="text-2xl font-bold text-yellow-400">+{amount} soles</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}