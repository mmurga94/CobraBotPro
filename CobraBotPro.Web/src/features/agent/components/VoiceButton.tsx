import { Mic, MicOff } from "lucide-react"
import { useAtom, useSetAtom, useAtomValue } from 'jotai'
import { useState } from 'react'
import { Button } from "../../../shared/components/ui/button"
import { Badge } from "../../../shared/components/ui/badge"
import { isListeningAtom, currentTranscriptAtom, dashboardStateAtom, mockDebtorsAtom } from '../atoms'
import { messageViewAtom } from "./MessageView/atom"
import { useVoiceRecording } from '../hooks/useVoiceRecording'
import { agentApi } from '../api/agentApi'
import { type MockDebtor, ActionType, type DebtCreatedData, type PersonDebtsData, type SummaryData, type DebtsListData, type DebtorsListData, type DebtSummaryData } from '../types'

export function VoiceButton() {
  const setMessageView = useSetAtom(messageViewAtom);
  const [isListening, setIsListening] = useAtom(isListeningAtom)
  const [currentTranscript, setCurrentTranscript] = useAtom(currentTranscriptAtom)
  const setDashboardState = useSetAtom(dashboardStateAtom)
  const setDebtors = useSetAtom(mockDebtorsAtom)
  const debtors = useAtomValue(mockDebtorsAtom)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { startRecording, stopRecording, error: recordingError } = useVoiceRecording()

  const processAgentResponse = (response: any) => {
    console.log(response)
    if (!response.success) {
      setError("Error procesando el comando")
      return
    }
    console.log(response)
    const actionType = response.action.type
    const actionData = response.action.data
    const speechText = response.speechText
    console.log(speechText)
    switch (actionType) {
      case ActionType.SE_NECESITA_MAS_INFORMACION || ActionType.ACCION_NO_IDENTIFICADA:
        setMessageView({ message: speechText })
        setDashboardState({ view: "mas-informacion" })
        break

      case ActionType.CREAR_DEUDA:
        const debtData = actionData as DebtCreatedData
        // Add to mock debtors for display
        const newDebtor: MockDebtor = {
          id: debtData.debtId.toString(),
          name: debtData.debtorName,
          amount: debtData.amount,
          description: debtData.description,
          timestamp: debtData.createdDate,
        }

        setDebtors((prev) => [newDebtor, ...prev])

        setDashboardState({
          view: "register",
          data: {
            name: debtData.debtorName,
            amount: debtData.amount,
            description: debtData.description,
            isNew: true
          },
        })
        break

      case ActionType.CONSULTAR_DEUDAS:
        // Show debts for a specific person
        if (actionData) {
          const debtsData = actionData as DebtsListData
          const debts = debtsData.debts.map((debt: DebtSummaryData) => ({
            id: debt.id.toString(),
            name: debt.debtorName,
            amount: debt.amount,
            description: debt.description,
            timestamp: debt.createdDate
          }))

          setDashboardState({
            view: "person_debts",
            data: {
              name: debts.length > 0 ? debts[0].name : "",
              debts: debts as MockDebtor[],
              total: debtsData.totalAmount
            } as PersonDebtsData
          })
        }
        break

      case ActionType.CONSULTAR_DEUDORES:
        // Show summary view
        if (actionData) {
          const debtorsData = actionData as DebtorsListData
          const debtorSummary = debtorsData.Debtors.map(debtor => ({
            name: debtor.FullName,
            total: debtor.TotalDebt,
            count: debtor.AccountsCount
          }))

          const totalAmount = debtorSummary.reduce((sum, d) => sum + d.total, 0)

          setDashboardState({
            view: "summary",
            data: {
              totalAmount,
              totalDebtors: debtorsData.TotalCount,
              debtorSummary,
              recentDebts: debtors.slice(0, 5)
            } as SummaryData
          })
        }
        break

      case ActionType.DATA_RETRIEVED:
        // Handle general data retrieval - could be debts or summary based on context
        if (actionData && actionData.Debts) {
          // This is DebtsListData
          const debtsData = actionData as DebtsListData
          const debts = debtsData.debts.map((debt: DebtSummaryData) => ({
            id: debt.id.toString(),
            name: debt.debtorName,
            amount: debt.amount,
            description: debt.description,
            timestamp: debt.createdDate
          }))

          setDashboardState({
            view: "person_debts",
            data: {
              name: debts.length > 0 ? debts[0].name : "",
              debts: debts as MockDebtor[],
              total: debtsData.totalAmount
            } as PersonDebtsData
          })
        } else if (actionData && actionData.Debtors) {
          // This is DebtorsListData
          const debtorsData = actionData as DebtorsListData
          const debtorSummary = debtorsData.Debtors.map(debtor => ({
            name: debtor.FullName,
            total: debtor.TotalDebt,
            count: debtor.AccountsCount
          }))

          const totalAmount = debtorSummary.reduce((sum, d) => sum + d.total, 0)

          setDashboardState({
            view: "summary",
            data: {
              totalAmount,
              totalDebtors: debtorsData.TotalCount,
              debtorSummary,
              recentDebts: debtors.slice(0, 5)
            } as SummaryData
          })
        }
        break

      default:
        setMessageView({ message: speechText })
        setDashboardState({ view: "mas-informacion" })
    }
  }

  const handleVoiceToggle = async () => {
    if (isListening) {
      // Stop recording and process
      setIsProcessing(true)
      setCurrentTranscript("Procesando...")

      try {
        const audioFile = await stopRecording()

        if (audioFile) {
          const response = await agentApi.sendAudio(audioFile)
          processAgentResponse(response)
        } else {
          setError("No se pudo grabar audio")
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Error procesando audio'
        setError(errorMessage)
        console.error('Error processing audio:', err)
      } finally {
        setIsListening(false)
        setIsProcessing(false)
        setCurrentTranscript("")
      }
    } else {
      // Start recording
      setError(null)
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

        {(error || recordingError) && (
          <div className="bg-red-800/50 border border-red-600/30 rounded-lg p-2 max-w-xs mx-auto">
            <p className="text-xs text-red-300">⚠️ {error || recordingError}</p>
          </div>
        )}
      </div>
    </div>
  )
}