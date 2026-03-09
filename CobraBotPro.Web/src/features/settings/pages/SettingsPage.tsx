import { useAtomValue } from 'jotai'
import { Check } from 'lucide-react'
import { localCurrencyAtom } from '../atoms/settingsAtom'
import { useUpdateLocalCurrency } from '../hooks/useUserSettings'
import { SUPPORTED_CURRENCIES } from '../types'

export function SettingsPage() {
  const localCurrency = useAtomValue(localCurrencyAtom)
  const { mutate: updateCurrency, isPending } = useUpdateLocalCurrency()

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-gray-900 via-gray-800 to-black pb-10">
      <div className="max-w-2xl mx-auto px-4 pt-16 md:pt-6 space-y-6">
        <div>
          <h1 className="text-white font-semibold text-xl">Configuración</h1>
          <p className="text-gray-400 text-sm mt-1">Personaliza tu experiencia en CobraBotPro</p>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-white font-medium">Moneda local</h2>
            <p className="text-gray-400 text-sm mt-0.5">
              Esta moneda se usará por defecto en formularios de gasto y al importar imágenes.
              USD siempre estará disponible como segunda opción.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SUPPORTED_CURRENCIES.map((currency) => {
              const isSelected = localCurrency === currency.code
              return (
                <button
                  key={currency.code}
                  onClick={() => updateCurrency(currency.code)}
                  disabled={isPending}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-left transition-all ${
                    isSelected
                      ? 'bg-green-600/20 border-green-500 text-white'
                      : 'bg-gray-700/50 border-gray-600 text-gray-300 hover:border-gray-500 hover:bg-gray-700'
                  }`}
                >
                  <span className="text-base font-bold w-8 text-center flex-shrink-0">
                    {currency.symbol}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{currency.name}</p>
                    <p className="text-xs text-gray-400">{currency.code}</p>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-green-400 flex-shrink-0" />}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-gray-600 bg-gray-700/30 opacity-60">
            <span className="text-base font-bold w-8 text-center flex-shrink-0 text-gray-300">$</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm text-gray-300">Dólar estadounidense</p>
              <p className="text-xs text-gray-500">USD — siempre disponible como segunda opción</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
