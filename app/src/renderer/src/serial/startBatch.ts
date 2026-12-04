import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { usePillTrackingStore } from '@renderer/store/pillTrackingStore'
import { startProduction } from './serialCommands'

/** Start recording a batch and tell the controller to run it. Needs auto mode. */
export function startBatch(lotNumber: string): void {
  usePillTrackingStore.getState().startNewCycle(lotNumber)
  startProduction()
  const { setRunning, setPaused } = useControllerStateStore.getState()
  setRunning(true)
  setPaused(false)
}
