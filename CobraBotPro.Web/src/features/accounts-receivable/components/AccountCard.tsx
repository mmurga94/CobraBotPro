import { useState } from 'react'
import { Calendar, User, AlertCircle, DollarSign, Pencil } from 'lucide-react'
import { Card, CardContent } from '../../../shared/components/ui/card'
import { Badge } from '../../../shared/components/ui/badge'
import { Button } from '../../../shared/components/ui/button'
import { AddDirectPaymentDialog } from '../../payments/components/AddDirectPaymentDialog'
import { AccountEditForm } from './AccountEditForm'
import { useUpdateAccountsReceivable } from '../hooks/useUpdateAccountsReceivable'
import type { AccountReceivable, UpdateAccountsReceivableDto } from '../types'
import { getAccountStatus, getDaysOverdue } from '../types'

interface AccountCardProps {
  account: AccountReceivable
}

export function AccountCard({ account }: AccountCardProps) {
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const updateMutation = useUpdateAccountsReceivable()
  const status = getAccountStatus(account)
  const daysOverdue = getDaysOverdue(account)

  const statusConfig = {
    paid: { label: 'Pagada', className: 'bg-green-600 hover:bg-green-600' },
    overdue: { label: 'Vencida', className: 'bg-red-600 hover:bg-red-600' },
    'due-soon': { label: 'Por Vencer', className: 'bg-yellow-600 hover:bg-yellow-600' },
    current: { label: 'Al Día', className: 'bg-blue-600 hover:bg-blue-600' },
  }

  const formatDate = (date: string | null) => {
    if (!date) return 'Sin fecha'
    const [year, month, day] = date.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString('es-PE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const handleUpdate = async (data: UpdateAccountsReceivableDto) => {
    try {
      await updateMutation.mutateAsync(data)
      setIsEditing(false)
    } catch (error) {
      console.error('Error updating account:', error)
    }
  }

  const handleCancel = () => {
    setIsEditing(false)
  }

  // Only allow editing if no payments have been made
  const canEdit = account.amount_paid === 0

  // If editing, show the edit form
  if (isEditing) {
    return (
      <Card className="bg-gray-800/90 border-gray-700 shadow-lg">
        <CardContent className="p-4">
          <div className="mb-4">
            <h3 className="font-semibold text-white">Editar Deuda - {account.debtor_name}</h3>
          </div>
          <AccountEditForm
            account={account}
            onSubmit={handleUpdate}
            onCancel={handleCancel}
            isLoading={updateMutation.isPending}
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-gray-800/90 border-gray-700 hover:border-yellow-400 transition-colors shadow-lg">
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-400">{account.debtor_name}</span>
          </div>
          <div className="flex items-center gap-2">
            {canEdit && (
              <Button
                onClick={() => setIsEditing(true)}
                size="sm"
                variant="outline"
                className="h-6 px-2 border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
              >
                <Pencil className="w-3 h-3" />
              </Button>
            )}
            <Badge className={statusConfig[status].className}>
              {statusConfig[status].label}
            </Badge>
          </div>
        </div>

        {/* Description */}
        <h3 className="font-semibold text-white mb-3 truncate">
          {account.description || 'Sin descripción'}
        </h3>

        {/* Amounts */}
        <div className="space-y-2 mb-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Monto original:</span>
            <span className="text-white font-medium">S/ {account.amount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Pagado:</span>
            <span className="text-green-400 font-medium">S/ {account.amount_paid.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm border-t border-gray-700 pt-2">
            <span className="text-gray-400 font-medium">Saldo pendiente:</span>
            <span className="text-yellow-400 font-bold">S/ {account.balance.toFixed(2)}</span>
          </div>
        </div>

        {/* Due date and overdue warning */}
        <div className="flex items-center justify-between text-sm text-gray-400">
          <div className="flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            <span>Vence: {formatDate(account.due_date)}</span>
          </div>
          {daysOverdue > 0 && (
            <div className="flex items-center gap-1 text-red-400">
              <AlertCircle className="w-4 h-4" />
              <span className="font-medium">{daysOverdue}d atraso</span>
            </div>
          )}
        </div>

        {/* Payment Button - Only show for unpaid accounts with balance */}
        {!account.paid && account.balance > 0 && (
          <Button
            onClick={() => setIsPaymentDialogOpen(true)}
            className="w-full mt-4 bg-green-600 hover:bg-green-700"
            size="sm"
          >
            <DollarSign className="w-4 h-4 mr-2" />
            Registrar Pago
          </Button>
        )}
      </CardContent>

      {/* Payment Dialog */}
      {isPaymentDialogOpen && (
        <AddDirectPaymentDialog
          open={isPaymentDialogOpen}
          onOpenChange={setIsPaymentDialogOpen}
          debtorId={account.debtor_id}
          debtorName={account.debtor_name}
          account={account}
        />
      )}
    </Card>
  )
}
