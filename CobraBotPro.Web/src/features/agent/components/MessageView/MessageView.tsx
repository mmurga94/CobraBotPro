import { HelpCircle } from "lucide-react"
import { Card, CardContent } from "../../../../shared/components/ui/card"

interface MessageViewProps {
  message: string
}

export function MessageView({ message }: MessageViewProps) {
  console.log(message)
  return (
    <div className="p-4 h-full">
      <div className="max-w-md mx-auto">
        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-yellow-400/20 rounded-full flex items-center justify-center flex-shrink-0">
                <HelpCircle className="w-5 h-5 text-yellow-400" />
              </div>
              <div className="flex-1">
                <p className="text-white text-sm leading-relaxed">{message}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}