import { apiClient } from '@/lib/apiClient'
import { SavingsGoal, SaveSavingsGoalDto } from '../types'

export const goalsApi = {
  getGoals: (): Promise<SavingsGoal[]> =>
    apiClient.get('/savings-goals'),
  createGoal: (data: SaveSavingsGoalDto): Promise<void> =>
    apiClient.post('/savings-goals', data),
  updateGoal: (id: number, data: SaveSavingsGoalDto): Promise<void> =>
    apiClient.put(`/savings-goals/${id}`, data),
  deleteGoal: (id: number): Promise<void> =>
    apiClient.delete(`/savings-goals/${id}`),
}
