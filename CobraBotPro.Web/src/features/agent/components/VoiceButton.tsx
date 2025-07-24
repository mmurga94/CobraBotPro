import { Mic, MicOff } from "lucide-react"
import { useAtom, useSetAtom } from 'jotai'
import { Button } from "../../../shared/components/ui/button"
import { Badge } from "../../../shared/components/ui/badge"
import { isListeningAtom, currentTranscriptAtom, dashboardStateAtom, mockDebtorsAtom } from '../atoms'
import type { MockDebtor } from '../types'

export function VoiceButton() {
  const [isListening, setIsListening] = useAtom(isListeningAtom)
  const [currentTranscript, setCurrentTranscript] = useAtom(currentTranscriptAtom)
  const setDashboardState = useSetAtom(dashboardStateAtom)
  const setDebtors = useSetAtom(mockDebtorsAtom)

  const processCommand = (transcript: string) => {
    const lowerTranscript = transcript.toLowerCase()

    if (lowerTranscript.includes("registra") || lowerTranscript.includes("anota")) {
      const amountMatch = transcript.match(/(\d+)\s*soles?/i)
      const nameMatch = transcript.match(/a\s+([a-záéíóúñ]+)/i)
      const conceptMatch = transcript.match(/por\s+([a-záéíóúñ\s]+)/i)

      if (amountMatch && nameMatch) {
        const amount = Number.parseInt(amountMatch[1])
        const name = nameMatch[1].charAt(0).toUpperCase() + nameMatch[1].slice(1)
        const concept = conceptMatch ? conceptMatch[1].trim() : "Sin descripción"

        const newDebtor: MockDebtor = {
          id: Date.now().toString(),
          name,
          amount,
          description: concept,
          timestamp: new Date().toISOString(),
        }

        setDebtors((prev) => [newDebtor, ...prev])

        setDashboardState({
          view: "register",
          data: { name, amount, description: concept, isNew: true },
        })
      }
    }
  }

  const handleVoiceToggle = () => {
    if (!isListening) {
      setIsListening(true)
      setCurrentTranscript("")
      setDashboardState({ view: "processing" })

      const commands = [
        "Registra 120 soles a Rubén por pollo",
        "Registra 35 soles a Ana por almuerzo",
        "Registra 200 soles a Pedro por préstamo",
        "Registra 80 soles a María por pizza",
      ]

      const randomCommand = commands[Math.floor(Math.random() * commands.length)]

      setTimeout(() => {
        setCurrentTranscript(randomCommand.split(" ").slice(0, 2).join(" ") + "...")
      }, 800)

      setTimeout(() => {
        setCurrentTranscript(randomCommand)
      }, 1800)

      setTimeout(() => {
        setIsListening(false)
        setCurrentTranscript("")
        processCommand(randomCommand)
      }, 3000)
    }
  }

  return (
    <div className="text-center space-y-4">
      <div className="relative">
        {isListening && (
          <>
            <div className="absolute inset-0 rounded-full border-2 border-yellow-400/30 animate-ping scale-110"></div>
            <div className="absolute inset-0 rounded-full border-2 border-yellow-400/20 animate-ping scale-125 delay-75"></div>
          </>
        )}

        <Button
          onClick={handleVoiceToggle}
          disabled={isListening}
          className={`
            w-16 h-16 rounded-full transition-all duration-300 transform hover:scale-105 active:scale-95
            ${isListening ? "bg-red-500 hover:bg-red-600 animate-pulse" : "bg-yellow-400 hover:bg-yellow-500 text-black"}
          `}
        >
          {isListening ? <MicOff className="w-6 h-6 text-white" /> : <Mic className="w-6 h-6 text-black" />}
        </Button>
      </div>

      <div className="space-y-2">
        <Badge
          variant="secondary"
          className={`text-xs px-3 py-1 ${isListening ? "bg-red-500/20 text-red-400 border-red-500/30" : "bg-yellow-400/20 text-yellow-400 border-yellow-400/30"}`}
        >
          {isListening ? "🎤 Escuchando..." : "💬 Toca para hablar"}
        </Badge>

        {currentTranscript && (
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-2 max-w-xs mx-auto">
            <p className="text-xs text-gray-300 italic">"{currentTranscript}"</p>
          </div>
        )}
      </div>
    </div>
  )
}