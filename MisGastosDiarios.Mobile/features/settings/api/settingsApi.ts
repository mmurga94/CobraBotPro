import { apiClient } from '../../../lib/apiClient'

/** `aiConsentAt`: cuándo aceptó que sus datos vayan a la IA; null si no aceptó (ver features/aiConsent). */
export type UserSettings = { localCurrency: string; aiConsentAt?: string | null }

export const settingsApi = {
  getSettings: () => apiClient.get<UserSettings>('/usersettings'),
  updateSettings: (data: UserSettings): Promise<void> => apiClient.put('/usersettings', data),
  setAiConsent: (accepted: boolean): Promise<void> => apiClient.put('/usersettings/ai-consent', { accepted }),
}
