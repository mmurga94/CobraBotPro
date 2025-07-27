import { atom } from 'jotai'
import type { DashboardData, Debtor } from '../types'

export const dashboardStateAtom = atom<DashboardData>({
  view: "welcome",
})

export const isListeningAtom = atom(false)

export const currentTranscriptAtom = atom("")

export const DebtorsAtom = atom<Debtor[]>([])