import { Mic, MicOff } from "lucide-react"
import { useAtom, useSetAtom } from 'jotai'
import { useState } from 'react'
import { Button } from "../../../shared/components/ui/button"
import { Badge } from "../../../shared/components/ui/badge"
import { isListeningAtom, currentTranscriptAtom, dashboardStateAtom } from '../atoms'
import { messageViewAtom } from "./MessageView/atom"
import { useVoiceRecording } from '../hooks/useVoiceRecording'
import { agentApi } from '../api/agentApi'
import { subscriptionApi } from '../../subscription/api/subscriptionApi'
import { subscriptionStatusAtom } from '../../subscription'
import type { EnhancedChatResponse } from "../types"

export function VoiceButton() {
  const [isListening, setIsListening] = useAtom(isListeningAtom)
  const [currentTranscript, setCurrentTranscript] = useAtom(currentTranscriptAtom)
  const setMessageView = useSetAtom(messageViewAtom);
  const setDashboardState = useSetAtom(dashboardStateAtom)
  const setSubscriptionStatus = useSetAtom(subscriptionStatusAtom)
  const [isProcessing, setIsProcessing] = useState(false)
  const { startRecording, stopRecording, error: recordingError } = useVoiceRecording()

  const processAgentResponse = (response: EnhancedChatResponse) => {
    if (!response.success) {
      setMessageView({ message: response.speechText, speech: response.speechText, isError: true })
      setDashboardState({ view: "bot-message" })
      return
    }

    setMessageView({ message: response.speechText, speech: response.speech })
    setDashboardState({ view: "bot-message" })
  }

  const handleVoiceToggle = async () => {
    if (isListening) {
      setIsProcessing(true)
      setCurrentTranscript("Procesando...")

      try {
        const audioFile = await stopRecording()

        if (audioFile) {
          const response: EnhancedChatResponse = await agentApi.sendAudio(audioFile)
          processAgentResponse(response)

          // Actualizar contador en tiempo real después de mensaje exitoso
          try {
            const updatedStatus = await subscriptionApi.getStatus()
            setSubscriptionStatus(updatedStatus)
          } catch (statusError) {
            console.error('Error updating subscription status:', statusError)
          }
        } else {
          setMessageView({ message: "No se pudo grabar el audio", speech: "No se pudo grabar el audio", isError: true })
          setDashboardState({ view: "bot-message" })
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Error procesando audio'

        // Si es error de límite alcanzado, mostrar mensaje Y actualizar estado
        if (errorMessage.includes('limit') || errorMessage.includes('Free message')) {
          // PRIMERO: Mostrar mensaje de error al usuario
          setMessageView({ message: errorMessage, speech: errorMessage, isError: true })
          setDashboardState({ view: "bot-message" })

          // SEGUNDO: Actualizar estado para que muestre paywall después
          try {
            const currentStatus = await subscriptionApi.getStatus()
            setSubscriptionStatus({ ...currentStatus, remainingFreeMessages: 0 })
          } catch (statusError) {
            // Si falla, forzar un estado que active el paywall
            setSubscriptionStatus({
              isActive: false,
              status: 'None',
              canPerformAction: false,
              remainingWaitSeconds: 0,
              remainingFreeMessages: 0
            })
          }
        } else {
          // Para otros errores, mostrar mensaje normal
          setMessageView({ message: errorMessage, speech: errorMessage, isError: true })
          setDashboardState({ view: "bot-message" })
        }
      } finally {
        setIsListening(false)
        setIsProcessing(false)
        setCurrentTranscript("")
      }
    } else {
      // Start recording
      setIsListening(true)
      setCurrentTranscript("")
      setDashboardState({ view: "processing" })

      try {
        await startRecording()
      } catch (err) {
        setIsListening(false)
        setDashboardState({ view: "welcome" })
      }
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
          disabled={isProcessing}
          className={`
            w-16 h-16 rounded-full transition-all duration-300 transform hover:scale-105 active:scale-95
            ${isListening ? "bg-red-500 hover:bg-red-600 animate-pulse" : "bg-yellow-400 hover:bg-yellow-500 text-black"}
            ${isProcessing ? "opacity-50 cursor-not-allowed" : ""}
          `}
        >
          {isListening ? <MicOff className="w-6 h-6 text-white" /> : <Mic className="w-6 h-6 text-black" />}
        </Button>
      </div>

      <div className="space-y-2">
        <Badge
          variant="secondary"
          className={`text-xs px-3 py-1 ${isListening
            ? "bg-red-500/20 text-red-400 border-red-500/30"
            : isProcessing
              ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
              : "bg-yellow-400/20 text-yellow-400 border-yellow-400/30"
            }`}
        >
          {isListening ? "🎤 Escuchando..." : isProcessing ? "⏳ Procesando..." : "💬 Toca para hablar"}
        </Badge>

        {currentTranscript && (
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-2 max-w-xs mx-auto">
            <p className="text-xs text-gray-300 italic">"{currentTranscript}"</p>
          </div>
        )}

        {recordingError && (
          <div className="bg-red-800/50 border border-red-600/30 rounded-lg p-2 max-w-xs mx-auto">
            <p className="text-xs text-red-300">⚠️ {recordingError}</p>
          </div>
        )}
      </div>
    </div>
  )
}