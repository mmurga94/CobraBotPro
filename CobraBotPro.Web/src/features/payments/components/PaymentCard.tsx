import { DollarSign, Calendar, CreditCard, ChevronDown, ChevronUp, FileText } from 'lucide-react'
import { useState } from 'react'
import type { Payment } from '../types'

interface PaymentCardProps {
  payment: Payment
}

export function PaymentCard({ payment }: PaymentCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN'
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-PE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getPaymentTypeLabel = (type: string) => {
    switch (type.toLowerCase()) {
      case 'cascade':
        return 'Pago en Cascada'
      case 'direct':
        return 'Pago Directo'
      default:
        return type
    }
  }

  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 p-4 hover:border-yellow-400 transition-all shadow-lg">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-white font-semibold">
              {formatCurrency(payment.totalAmount)}
            </h3>
            <p className="text-sm text-gray-400">
              Pago #{payment.paymentId}
            </p>
          </div>
        </div>
        <div className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs font-medium">
          Pagado
        </div>
      </div>

      {/* Payment Info */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Calendar className="w-4 h-4" />
          <span>{formatDate(payment.paymentDate)}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <CreditCard className="w-4 h-4" />
          <span>{getPaymentTypeLabel(payment.paymentType)}</span>
        </div>
        {payment.description && (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <FileText className="w-4 h-4 flex-shrink-0" />
            <span>{payment.description}</span>
          </div>
        )}
      </div>

      {/* Applications Summary */}
      <div className="border-t border-gray-700 pt-3">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between text-sm text-gray-300 hover:text-white transition-colors"
        >
          <span className="font-medium">
            Aplicado a {payment.applicationsCount} {payment.applicationsCount === 1 ? 'cuenta' : 'cuentas'}
          </span>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        {/* Expanded Applications */}
        {isExpanded && payment.applications.length > 0 && (
          <div className="mt-3 space-y-2">
            {payment.applications.map((app, index) => (
              <div
                key={`${app.accountsReceivableId}-${index}`}
                className="bg-gray-900/50 rounded p-3 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">
                    {app.accountsReceivableDescription}
                  </span>
                  <span className="text-sm font-medium text-green-400">
                    {formatCurrency(app.amountApplied)}
                  </span>
                </div>
                <div className="text-xs text-gray-500">
                  Cuenta #{app.accountsReceivableId}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
