import { create } from 'zustand'

export type CoverView = 'closed' | 'clear' | 'off'

interface CoverStore {
  view: CoverView
  setView: (view: CoverView) => void
}

/**
 * The outer cover in the 3D view. Only the simulator turns it on: the real machine does not
 * have one, and the desktop app has to show what is really there.
 */
export const useCoverStore = create<CoverStore>((set) => ({
  view: 'off',
  setView: (view) => set({ view }),
}))
