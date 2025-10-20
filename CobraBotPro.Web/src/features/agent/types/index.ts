export type DashboardView = "welcome" | "processing" | "bot-message";

export interface DashboardData {
  view: DashboardView
}

export interface EnhancedChatResponse {
  speechText: string,
  speech: string,
  success: boolean
}