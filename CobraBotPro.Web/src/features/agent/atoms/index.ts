import { atom } from 'jotai'
import type { DashboardData, MockDebtor } from '../types'

export const dashboardStateAtom = atom<DashboardData>({
  view: "welcome",
})

export const isListeningAtom = atom(false)

export const currentTranscriptAtom = atom("")

export const mockDebtorsAtom = atom<MockDebtor[]>([
  {
    id: "1",
    name: "Miguel",
    amount: 50,
    description: "Taxi",
    timestamp: "2024-01-15T10:30:00Z",
  },
  {
    id: "2",
    name: "Julia",
    amount: 80,
    description: "Torta",
    timestamp: "2024-01-15T09:15:00Z",
  },
  {
    id: "3",
    name: "Julia",
    amount: 25,
    description: "Café",
    timestamp: "2024-01-14T15:20:00Z",
  },
  {
    id: "4",
    name: "Carlos",
    amount: 120,
    description: "Almuerzo",
    timestamp: "2024-01-13T13:45:00Z",
  },
])