import { useState } from 'react'
import { X, AlertTriangle } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'

interface DeleteDebtorDialogProps {
  debtorName: string
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  isLoading?: boolean
}

export function DeleteDebtorDialog({
  debtorName,
  isOpen,
  onClose,
  onConfirm,
  isLoading = false
}: DeleteDebtorDialogProps) {
  const [confirmText, setConfirmText] = useState('')

  if (!isOpen) return null

  const isConfirmValid = confirmText.toLowerCase() === 'confirmar'

  const handleConfirm = () => {
    if (isConfirmValid) {
      onConfirm()
    }
  }

  const handleClose = () => {
    setConfirmText('')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-xl w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-500/20 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <h2 className="text-xl font-semibold text-white">Eliminar Deudor</h2>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-white transition-colors"
            disabled={isLoading}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-gray-300">
            Estás a punto de eliminar al deudor <span className="font-semibold text-white">{debtorName}</span>.
          </p>
          <p className="text-gray-400 text-sm">
            Esta acción no se puede deshacer. Todas las cuentas por cobrar asociadas también serán eliminadas.
          </p>
          <div className="space-y-2">
            <label className="text-sm text-gray-400">
              Para confirmar, escribe <span className="font-semibold text-white">confirmar</span> a continuación:
            </label>
            <Input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="confirmar"
              className="bg-gray-700 border-gray-600 text-white"
              disabled={isLoading}
              autoFocus
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-700">
          <Button
            variant="outline"
            onClick={handleClose}
            className="border-gray-600 text-gray-300 hover:bg-gray-700"
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!isConfirmValid || isLoading}
            className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Eliminando...' : 'Eliminar Deudor'}
          </Button>
        </div>
      </div>
    </div>
  )
}
