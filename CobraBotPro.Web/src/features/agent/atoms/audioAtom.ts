import { atom } from 'jotai'

export interface AudioState {
  isGlobalAudioPlaying: boolean
  currentAudioMessage: string
  autoPlayEnabled: boolean
}

export const audioStateAtom = atom<AudioState>({
  isGlobalAudioPlaying: false,
  currentAudioMessage: '',
  autoPlayEnabled: true
})

// Derived atom to control global audio state
export const setGlobalAudioPlayingAtom = atom(
  null,
  (get, set, isPlaying: boolean) => {
    const currentState = get(audioStateAtom)
    set(audioStateAtom, {
      ...currentState,
      isGlobalAudioPlaying: isPlaying
    })
  }
)

// Derived atom to set current audio message
export const setCurrentAudioMessageAtom = atom(
  null,
  (get, set, message: string) => {
    const currentState = get(audioStateAtom)
    set(audioStateAtom, {
      ...currentState,
      currentAudioMessage: message
    })
  }
)

// Derived atom to toggle auto-play
export const toggleAutoPlayAtom = atom(
  null,
  (get, set) => {
    const currentState = get(audioStateAtom)
    set(audioStateAtom, {
      ...currentState,
      autoPlayEnabled: !currentState.autoPlayEnabled
    })
  }
)