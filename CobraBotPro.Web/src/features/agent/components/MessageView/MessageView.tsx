import { Bot, VolumeX, Pause, Play, AlertTriangle } from "lucide-react"
import { Card, CardContent } from "../../../../shared/components/ui/card"
import { Button } from "../../../../shared/components/ui/button"
import { useTextToSpeech } from "../../hooks/useTextToSpeech"
import { useAtom } from "jotai"
import { audioStateAtom, setGlobalAudioPlayingAtom, setCurrentAudioMessageAtom } from "../../atoms/audioAtom"
import { useEffect, useState } from "react"

interface MessageViewProps {
  message: string,
  speech: string,
  isError?: boolean
}

export function MessageView({ message, speech, isError = false }: MessageViewProps) {
  const { speak, stop, pause, resume, isPlaying, isPaused, isSupported, error } = useTextToSpeech()
  const [audioState] = useAtom(audioStateAtom)
  const [, setGlobalAudioPlaying] = useAtom(setGlobalAudioPlayingAtom)
  const [, setCurrentAudioMessage] = useAtom(setCurrentAudioMessageAtom)
  const [hasAutoPlayed, setHasAutoPlayed] = useState(false)

  // Auto-play when message changes and auto-play is enabled
  useEffect(() => {
    if (speech && audioState.autoPlayEnabled && !hasAutoPlayed && isSupported) {
      speak(speech)
      setCurrentAudioMessage(speech)
      setHasAutoPlayed(true)
    }
  }, [speech, audioState.autoPlayEnabled, hasAutoPlayed, speak, isSupported, setCurrentAudioMessage])

  // Update global audio state
  useEffect(() => {
    setGlobalAudioPlaying(isPlaying)
  }, [isPlaying, setGlobalAudioPlaying])

  // Reset hasAutoPlayed when message changes
  useEffect(() => {
    setHasAutoPlayed(false)
  }, [speech])

  const handlePlayPause = () => {
    if (isPlaying && !isPaused) {
      pause()
    } else if (isPaused) {
      resume()
    } else {
      speak(speech)
      setCurrentAudioMessage(speech)
    }
  }

  const handleStop = () => {
    stop()
    setCurrentAudioMessage('')
  }

  return (
    <div className="pt-16 px-4 pb-4 md:p-4 h-full">
      <div className="max-w-md mx-auto">
        <Card className={isError ? "bg-red-800/90 border-red-700 shadow-2xl" : "bg-gray-800/90 border-gray-700 shadow-2xl"}>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${isError ? "bg-red-400/20" : "bg-yellow-400/20"}`}>
                {isError ? (
                  <AlertTriangle className="w-5 h-5 text-red-400" />
                ) : (
                  <Bot className="w-5 h-5 text-yellow-400" />
                )}
                {isPlaying && (
                  <div className={`absolute w-10 h-10 rounded-full border-2 animate-ping ${isError ? "border-red-400/30" : "border-yellow-400/30"}`}></div>
                )}
              </div>
              <div className="flex-1">
                <p className="text-white text-sm leading-relaxed whitespace-pre-line">{message}</p>
                {error && (
                  <p className="text-red-400 text-xs mt-1">⚠️ {error}</p>
                )}
              </div>
              {isSupported && (
                <div className="flex space-x-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handlePlayPause}
                    className={`h-8 w-8 p-0 ${isError ? "text-red-400 hover:text-red-300 hover:bg-red-400/10" : "text-yellow-400 hover:text-yellow-300 hover:bg-yellow-400/10"}`}
                  >
                    {isPlaying && !isPaused ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleStop}
                    className={`h-8 w-8 p-0 ${isError ? "text-red-400 hover:text-red-300 hover:bg-red-400/10" : "text-yellow-400 hover:text-yellow-300 hover:bg-yellow-400/10"}`}
                    disabled={!isPlaying}
                  >
                    <VolumeX className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}