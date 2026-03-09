import { apiClient } from '../../../shared/api/apiClient'
import type { UserSettings } from '../types'

export const settingsApi = {
  getSettings: () => apiClient.get<UserSettings>('/usersettings'),
  updateSettings: (data: UserSettings) => apiClient.put<void>('/usersettings', data),
}
