import { atom } from 'jotai'
import type { DashboardData } from '../types'

export const dashboardStateAtom = atom<DashboardData>({
  view: "welcome",
})

export const isListeningAtom = atom(false)

export const currentTranscriptAtom = atom("")