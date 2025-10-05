import { Pencil, Phone } from 'lucide-react'

interface DebtorInfoHeaderProps {
  debtorName: string
  phone?: string
  onEdit: () => void
}

export function DebtorInfoHeader({
  debtorName,
  phone,
  onEdit
}: DebtorInfoHeaderProps) {
  return (
    <div className="flex-1">
      <div className="flex items-center gap-2 mb-2">
        <h1 className="text-3xl font-bold text-white">{debtorName}</h1>
        <button
          onClick={onEdit}
          className="text-gray-400 hover:text-white transition-colors"
          aria-label="Editar deudor"
        >
          <Pencil className="w-5 h-5" />
        </button>
      </div>
      {phone && (
        <div className="flex items-center gap-2 text-gray-400">
          <Phone className="w-4 h-4" />
          <span>{phone}</span>
        </div>
      )}
    </div>
  )
}
