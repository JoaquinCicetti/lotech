import { AppMode } from '@renderer/types'
import { create } from 'zustand'

export type Panel = 'settings' | 'alarms' | 'log'

interface UIStore {
  /** The mode the controller last reported, not the one last requested */
  currentMode: AppMode
  openPanel: Panel | null

  setMode: (mode: AppMode) => void
  togglePanel: (panel: Panel) => void
  closePanel: () => void
}

export const useUIStore = create<UIStore>((set) => ({
  currentMode: AppMode.MANUAL,
  openPanel: null,

  setMode: (currentMode) => set({ currentMode }),
  togglePanel: (panel) => set((state) => ({ openPanel: state.openPanel === panel ? null : panel })),
  closePanel: () => set({ openPanel: null }),
}))
