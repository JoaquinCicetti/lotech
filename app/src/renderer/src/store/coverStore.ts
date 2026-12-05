import type { CoverButton } from '@renderer/components/3d/coverControls'
import { create } from 'zustand'

export type CoverView = 'closed' | 'clear' | 'off'

interface CoverStore {
  view: CoverView
  setView: (view: CoverView) => void
  /** What the buttons on the cover do. The simulator provides it. */
  onButton: ((button: CoverButton) => void) | null
}

/**
 * The outer cover in the 3D view. Only the simulator turns it on: in the desktop app it would
 * hide the parts the operator has to watch, and its buttons are on the real machine.
 */
export const useCoverStore = create<CoverStore>((set) => ({
  view: 'off',
  setView: (view) => set({ view }),
  onButton: null,
}))
