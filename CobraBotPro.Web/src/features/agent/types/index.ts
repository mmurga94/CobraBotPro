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