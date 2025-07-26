export type DashboardView = "welcome" | "processing" | "register" | "person_debts" | "summary" | "mas-informacion";

export interface DashboardData {
  view: DashboardView
  data?: {
    name?: string
    amount?: number
    description?: string
    isNew?: boolean
  }
}

export interface MockDebtor {
  id: string
  name: string
  amount: number
  description: string
  timestamp: string
}

// Backend API Types
export enum ActionType {
  CONSULTAR_DEUDORES = 0,
  CONSULTAR_DEUDAS = 1,
  CREAR_DEUDA = 2,
  CREAR_DEUDOR = 3,
  REGISTRAR_PAGO = 4,
  CREAR_DEUDOR_Y_DEUDA = 5,
  CONSULTAR_PAGOS = 6,
  DATA_RETRIEVED = 7,
  SE_NECESITA_MAS_INFORMACION = 8,
  ACCION_NO_IDENTIFICADA = 9,
  ERROR = 10
}

export interface ActionInfo {
  Type: ActionType
  Data?: any
}

export interface EnhancedChatResponse {
  SpeechText: string
  Action: ActionInfo
  Success: boolean
}

export interface DebtCreatedData {
  debtId: number
  debtorName: string
  amount: number
  description: string
  createdDate: string
}

// Additional data interfaces for new views
export interface PersonDebtsData {
  name: string
  debts: MockDebtor[]
  total: number
}

export interface DebtorSummary {
  name: string
  total: number
  count: number
}

export interface SummaryData {
  totalAmount: number
  totalDebtors: number
  debtorSummary: DebtorSummary[]
  recentDebts: MockDebtor[]
}

// Additional backend data models
export interface DebtorsListData {
  Debtors: DebtorSummaryData[]
  TotalCount: number
}

export interface DebtorSummaryData {
  Id: number
  FullName: string
  TotalDebt: number
  AccountsCount: number
}

export interface DebtsListData {
  debts: DebtSummaryData[]
  totalAmount: number
  totalCount: number
}

export interface DebtSummaryData {
  id: number
  debtorName: string
  amount: number
  amountPaid: number
  balance: number
  description: string
  createdDate: string
}