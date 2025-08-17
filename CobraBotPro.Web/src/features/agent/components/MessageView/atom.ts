import { atom } from 'jotai'
import type { messageViewState } from './type'

export const messageViewAtom = atom<messageViewState>({ message: "", speech: "" })