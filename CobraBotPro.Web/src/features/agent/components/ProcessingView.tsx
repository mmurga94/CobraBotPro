import { Bot } from "lucide-react"
import { Progress } from "../../../shared/components/ui/progress"

export function ProcessingView() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center space-y-6">
        <div className="w-16 h-16 bg-yellow-400 rounded-full flex items-center justify-center mx-auto animate-pulse">
          <Bot className="w-8 h-8 text-black" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Procesando...</h2>
          <Progress value={66} className="w-48 mt-4 bg-gray-800" />
        </div>
      </div>
    </div>
  )
}