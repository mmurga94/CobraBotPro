import { Users } from 'lucide-react'

export function DebtorsPage() {
  return (
    <div className="h-full flex items-center justify-center bg-black">
      <div className="text-center">
        <div className="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
          <Users className="w-12 h-12 text-gray-400" />
        </div>
        <h1 className="text-3xl font-bold text-white mb-3">Gestión de Deudores</h1>
        <p className="text-gray-400 text-lg">Próximamente: Lista de deudores y gestión de cuentas</p>
      </div>
    </div>
  )
}
