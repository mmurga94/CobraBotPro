import { apiClient } from '@/lib/apiClient'
import { Debt, Debtor, Payment, SaveDebtDto, SaveDebtorDto, SaveSplitTemplateDto, SplitTemplate } from '../types'

// Son los mismos endpoints que usa CobraBotPro.Web. Deudores y deudas vienen en snake_case y los pagos en
// camelCase: acá se pasa todo a los tipos de la app.

type DebtorDto = {
  debtor_id: number
  name: string
  phone?: string | null
  total_debt: number
}

type DebtDto = {
  account_receivable_id: number
  debtor_id: number
  debtor_name: string
  description: string
  amount: number
  amount_paid: number
  balance: number
  created_at: string
  due_date: string | null
  paid: boolean
}

type DebtorPaymentsDto = {
  payments: {
    paymentId: number
    totalAmount: number
    paymentDate: string
    paymentType: 'Cascade' | 'Direct'
    description?: string | null
    applications: {
      accountsReceivableId: number
      amountApplied: number
      accountsReceivableDescription: string
    }[]
  }[]
}

function toDebtor(d: DebtorDto): Debtor {
  return { id: d.debtor_id, name: d.name, phone: d.phone || null, totalDebt: d.total_debt }
}

function toDebt(d: DebtDto): Debt {
  return {
    id: d.account_receivable_id,
    debtorId: d.debtor_id,
    debtorName: d.debtor_name,
    description: d.description,
    amount: d.amount,
    amountPaid: d.amount_paid,
    balance: d.balance,
    createdAt: d.created_at,
    dueDate: d.due_date,
    paid: d.paid,
  }
}

function toPayments(dto: DebtorPaymentsDto): Payment[] {
  return dto.payments.map(p => ({
    id: p.paymentId,
    amount: p.totalAmount,
    date: p.paymentDate,
    type: p.paymentType,
    description: p.description || null,
    applications: p.applications.map(a => ({
      debtId: a.accountsReceivableId,
      debtDescription: a.accountsReceivableDescription,
      amount: a.amountApplied,
    })),
  }))
}

type WhatsAppMessageDto = { phone: string; message: string; whatsapp_url: string }

export const debtsApi = {
  getDebtors: async (): Promise<Debtor[]> =>
    (await apiClient.get<DebtorDto[]>('/debtors')).map(toDebtor),
  /** Responde 201 sin el id: quien lo necesite lo busca por nombre (el backend no deja repetirlo). */
  createDebtor: (data: SaveDebtorDto): Promise<void> =>
    apiClient.post('/debtors', data),
  updateDebtor: (id: number, data: SaveDebtorDto): Promise<void> =>
    apiClient.put('/debtors', { id, ...data }),
  /** Borra también sus deudas. Con pagos registrados el backend no puede (la app no lo ofrece). */
  deleteDebtor: (id: number): Promise<void> =>
    apiClient.delete(`/debtors?debtorId=${id}`),

  /**
   * El mensaje de cobro con sus deudas pendientes y el enlace de WhatsApp (sin la firma de CobraBotPro). Con
   * `dueDate` (yyyy-mm-dd), solo las que vencen hasta esa fecha (lo vencido incluido, las sin fecha no).
   */
  getWhatsAppUrl: async (debtorId: number, dueDate: string | null = null): Promise<string> => {
    const query = `signature=false${dueDate ? `&dueDate=${dueDate}` : ''}`
    return (await apiClient.get<WhatsAppMessageDto>(`/debtors/${debtorId}/whatsapp-message?${query}`)).whatsapp_url
  },
  /** Las deudas sin pagar de todos los deudores: lo vencido y lo próximo de la lista. */
  getUnpaidDebts: async (): Promise<Debt[]> =>
    (await apiClient.get<DebtDto[]>('/accounts-receivable?paid=false')).map(toDebt),
  getDebtsByDebtor: async (debtorId: number): Promise<Debt[]> =>
    (await apiClient.get<DebtDto[]>(`/accounts-receivable/debtor/${debtorId}`)).map(toDebt),
  createDebt: (debtorId: number, data: SaveDebtDto): Promise<void> =>
    apiClient.post('/accounts-receivable', { debtorId, ...data }),
  /** El backend no deja editar una deuda que ya tiene pagos. */
  updateDebt: (id: number, data: SaveDebtDto): Promise<void> =>
    apiClient.put('/accounts-receivable', { id, ...data }),
  /** Solo sin pagos (los pagos son del deudor): para cuando se anotó a la persona equivocada. */
  moveDebt: (id: number, debtorId: number): Promise<void> =>
    apiClient.put(`/accounts-receivable/${id}/debtor`, { debtorId }),
  /** Solo sin pagos. */
  deleteDebt: (id: number): Promise<void> =>
    apiClient.delete(`/accounts-receivable/${id}`),

  getPaymentsByDebtor: async (debtorId: number): Promise<Payment[]> =>
    toPayments(await apiClient.get<DebtorPaymentsDto>(`/payments/debtor/${debtorId}`)),
  /** Reparte el pago entre sus deudas, primero las que vencen antes (las que no tienen fecha, al final). */
  addPaymentToAll: (debtorId: number, amount: number, description: string | null): Promise<void> =>
    apiClient.post('/payments/cascade', { debtorId, totalAmount: amount, description }),
  addPaymentToDebt: (debtorId: number, debtId: number, amount: number, description: string | null): Promise<void> =>
    apiClient.post('/payments/direct', { debtorId, accountsReceivableId: debtId, amount, description }),

  // Plantillas de reparto ("Me lo deben" de un consumo entre varios). En camelCase, como los pagos.
  getSplitTemplates: (): Promise<SplitTemplate[]> =>
    apiClient.get<SplitTemplate[]>('/split-templates'),
  createSplitTemplate: async (data: SaveSplitTemplateDto): Promise<number> =>
    (await apiClient.post<{ id: number }>('/split-templates', data)).id,
  updateSplitTemplate: (id: number, data: SaveSplitTemplateDto): Promise<void> =>
    apiClient.put(`/split-templates/${id}`, data),
  deleteSplitTemplate: (id: number): Promise<void> =>
    apiClient.delete(`/split-templates/${id}`),
}
