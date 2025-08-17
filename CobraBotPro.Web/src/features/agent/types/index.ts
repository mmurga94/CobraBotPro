export type DashboardView = "welcome" | "processing" | "mas-informacion";

export interface DashboardData {
  view: DashboardView
}

export interface EnhancedChatResponse {
  speechText: string,
  speech: string,
  success: boolean
}