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
  description?: string
  applicationsCount: number
  applications: PaymentApplication[]
}

export interface PaymentsByDebtorResponse {
  debtorId: number
  debtorName: string
  payments: Payment[]
}

export interface AddDirectPaymentDto {
  debtorId: number
  accountsReceivableId: number
  amount: number
  description?: string
  paymentDate?: string  // Format: "YYYY-MM-DD", optional, defaults to today
}

export interface AddDirectPaymentResponse {
  paymentId: number
  amount: number
  paymentDate: string
  accountsReceivableId: number
  accountDescription: string
  remainingBalance: number
}

export interface AddCascadePaymentDto {
  debtorId: number
  totalAmount: number
  description?: string
}

export interface ApplicationDetail {
  accountsReceivableId: number
  accountDescription: string
  amountApplied: number
  remainingBalance: number
}

export interface AddCascadePaymentResponse {
  paymentId: number
  totalAmount: number
  paymentDate: string
  applications: ApplicationDetail[]
}
