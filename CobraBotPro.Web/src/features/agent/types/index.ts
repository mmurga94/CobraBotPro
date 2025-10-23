export type DashboardView = "welcome" | "listening" | "processing" | "bot-message";

export interface DashboardData {
  view: DashboardView
}

export interface EnhancedChatResponse {
  speechText: string,
  speech: string,
  success: boolean
}