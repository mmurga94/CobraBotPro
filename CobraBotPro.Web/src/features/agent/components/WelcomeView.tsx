import { User, DollarSign } from "lucide-react"
import { useAtomValue } from 'jotai'
import { mockDebtorsAtom } from '../atoms'

export function WelcomeView() {
  const debtors = useAtomValue(mockDebtorsAtom)
  
  const uniqueDebtors = [...new Set(debtors.map((d) => d.name))]
  const totalAmount = debtors.reduce((sum, d) => sum + d.amount, 0)

  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center space-y-6 px-4">
        <div className="w-20 h-20 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto">
          <DollarSign className="w-10 h-10 text-black" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">VoiceDebt</h2>
          <p className="text-yellow-400 font-medium">Gestiona tus deudas con voz</p>
        </div>
        <div className="grid grid-cols-2 gap-4 max-w-xs mx-auto">
          <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
            <User className="w-6 h-6 text-yellow-400 mb-2 mx-auto" />
            <p className="text-lg font-bold text-white">{uniqueDebtors.length}</p>
            <p className="text-xs text-gray-400">Deudores</p>
          </div>
          <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
            <DollarSign className="w-6 h-6 text-yellow-400 mb-2 mx-auto" />
            <p className="text-lg font-bold text-white">{totalAmount}</p>
            <p className="text-xs text-gray-400">Soles</p>
          </div>
        </div>
      </div>
    </div>
  )
}