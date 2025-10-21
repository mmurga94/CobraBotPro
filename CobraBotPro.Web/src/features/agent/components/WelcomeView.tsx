import { DollarSign, MessageSquare, Wallet, HelpCircle, Calendar } from "lucide-react"

export function WelcomeView() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center space-y-6 px-4 max-w-md mx-auto">
        <div className="w-20 h-20 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto">
          <DollarSign className="w-10 h-10 text-black" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Cobra Bot Pro</h2>
          <p className="text-yellow-400 font-medium">Gestiona tus deudas con voz</p>
        </div>

        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 text-left">
          <h3 className="text-sm font-semibold text-yellow-400 mb-4 text-center">Ejemplos de comandos</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <MessageSquare className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-white">"Juan Pérez me debe 500 soles por préstamo"</p>
                <p className="text-xs text-gray-400">Registra un nuevo deudor con deuda</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-white">"María debe 300 soles por alquiler, vence el 15 de enero"</p>
                <p className="text-xs text-gray-400">Registra deuda con descripción y fecha de vencimiento</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Wallet className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-white">"Juan pagó 200 soles"</p>
                <p className="text-xs text-gray-400">Registra un pago</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <HelpCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-white">"¿Cuánto me debe María?"</p>
                <p className="text-xs text-gray-400">Consulta saldos</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}