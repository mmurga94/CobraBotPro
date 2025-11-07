export interface PaymentApplication {
  accountsReceivableId: number
  amountApplied: number
  accountsReceivableDescription: string
}

export interface Payment {
  paymentId: number
  totalAmount: number
  paymentDate: string
  paymentType: string
  applicationsCount: number
  applications: PaymentApplication[]
}

export interface PaymentsByDebtorResponse {
  debtorId: number
  debtorName: string
  payments: Payment[]
}
