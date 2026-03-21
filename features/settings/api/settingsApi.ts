import { apiClient } from '../../../lib/apiClient'

export type UserSettings = { localCurrency: string }

export const settingsApi = {
  getSettings: () => apiClient.get<UserSettings>('/usersettings'),
}
