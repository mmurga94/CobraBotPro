import { useState } from 'react'
import { Calendar, AlertCircle, Pencil } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../shared/components/ui/table'
import { Badge } from '../../../shared/components/ui/badge'
import { Button } from '../../../shared/components/ui/button'
import { Dialog } from '../../../shared/components/ui/dialog'
import { AccountEditForm } from './AccountEditForm'
import { useUpdateAccountsReceivable } from '../hooks/useUpdateAccountsReceivable'
import type { AccountReceivable, UpdateAccountsReceivableDto } from '../types'
import { getAccountStatus, getDaysOverdue } from '../types'

interface AccountTableProps {
  accounts: AccountReceivable[]
}

export function AccountTable({ accounts }: AccountTableProps) {
  const [editingAccount, setEditingAccount] = useState<AccountReceivable | null>(null)
  const updateMutation = useUpdateAccountsReceivable()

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
      setEditingAccount(null)
    } catch (error) {
      console.error('Error updating account:', error)
    }
  }

  const handleCancel = () => {
    setEditingAccount(null)
  }

  return (
    <>
    <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-gray-700 hover:bg-gray-800">
            <TableHead className="text-gray-400 font-semibold text-xs md:text-sm">Deudor</TableHead>
            <TableHead className="text-gray-400 font-semibold text-xs md:text-sm">
              Descripción
            </TableHead>
            <TableHead className="text-gray-400 font-semibold text-right text-xs md:text-sm">Monto</TableHead>
            <TableHead className="text-gray-400 font-semibold text-right text-xs md:text-sm hidden sm:table-cell">
              Pagado
            </TableHead>
            <TableHead className="text-gray-400 font-semibold text-right text-xs md:text-sm">Saldo</TableHead>
            <TableHead className="text-gray-400 font-semibold text-xs md:text-sm">Vencimiento</TableHead>
            <TableHead className="text-gray-400 font-semibold text-xs md:text-sm">Estado</TableHead>
            <TableHead className="text-gray-400 font-semibold text-xs md:text-sm">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((account) => {
            const status = getAccountStatus(account)
            const daysOverdue = getDaysOverdue(account)

            return (
              <TableRow
                key={account.account_receivable_id}
                className="border-gray-700 hover:bg-gray-750"
              >
                <TableCell className="text-white font-medium text-xs md:text-sm">
                  {account.debtor_name}
                </TableCell>
                <TableCell className="text-gray-400 max-w-[120px] md:max-w-xs truncate text-xs md:text-sm">
                  {account.description || 'Sin descripción'}
                </TableCell>
                <TableCell className="text-white text-right text-xs md:text-sm">
                  S/ {account.amount.toFixed(2)}
                </TableCell>
                <TableCell className="text-green-400 text-right hidden sm:table-cell text-xs md:text-sm">
                  S/ {account.amount_paid.toFixed(2)}
                </TableCell>
                <TableCell className="text-yellow-400 font-bold text-right text-xs md:text-sm">
                  S/ {account.balance.toFixed(2)}
                </TableCell>
                <TableCell className="text-gray-400">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1 text-xs">
                      <Calendar className="w-3 h-3" />
                      <span>{formatDate(account.due_date)}</span>
                    </div>
                    {daysOverdue > 0 && (
                      <div className="flex items-center gap-1 text-red-400 text-xs">
                        <AlertCircle className="w-3 h-3" />
                        <span>{daysOverdue}d atraso</span>
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge className={`${statusConfig[status].className} text-xs`}>
                    {statusConfig[status].label}
                  </Badge>
                </TableCell>
                <TableCell>
                  {account.amount_paid === 0 && (
                    <Button
                      onClick={() => setEditingAccount(account)}
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
                    >
                      <Pencil className="w-3 h-3" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>

    {/* Edit Dialog */}
    <Dialog
      open={editingAccount !== null}
      onOpenChange={handleCancel}
      title={`Editar Deuda - ${editingAccount?.debtor_name || ''}`}
    >
      {editingAccount && (
        <AccountEditForm
          account={editingAccount}
          onSubmit={handleUpdate}
          onCancel={handleCancel}
          isLoading={updateMutation.isPending}
        />
      )}
    </Dialog>
    </>
  )
}
