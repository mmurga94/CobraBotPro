export type DashboardView = "welcome" | "processing" | "register"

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
  ERROR = 8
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