import {
  emergencyStop,
  pauseProduction,
  resetSystem,
  resumeProduction,
  setAutoMode,
  startProduction,
  updateDosing,
} from '@renderer/serial/serialCommands'
import { useAlarmStore } from '@renderer/store/alarmStore'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { CycleData, usePillTrackingStore } from '@renderer/store/pillTrackingStore'
import { useSettingsStore } from '@renderer/store/settingsStore'
import { toast } from 'sonner'
import { APP_ALARMS } from './alarms'

const STOP_CONFIRMATION_MS = 1500
const START_CONFIRMATION_MS = 3000

/** Ask the controller to stop everything, and say so loudly if it does not answer. */
export async function stopEverything(): Promise<void> {
  const store = useControllerStateStore
  store.setState({ stopRequest: 'pending', isEmergencyStopped: true, startPending: false })

  const giveUp = (): void => {
    if (store.getState().stopRequest !== 'pending') return
    store.setState({ stopRequest: 'unconfirmed' })
    useAlarmStore.getState().raise(APP_ALARMS.stopUnconfirmed)
  }
  setTimeout(giveUp, STOP_CONFIRMATION_MS)
  if (!(await emergencyStop())) giveUp()
}

export async function startBatch(lotNumber: string, lotSize: number): Promise<void> {
  const settings = useSettingsStore.getState()
  settings.updateDosing('lotSize', lotSize)
  const { wheelDivisions, motorSpeed } = settings.dosing
  if (!(await updateDosing(wheelDivisions, lotSize, motorSpeed))) return

  // Something may have gone wrong while the settings were being sent
  const store = useControllerStateStore
  if (store.getState().isEmergencyStopped) return

  usePillTrackingStore.getState().startNewCycle(lotNumber)
  store.setState({ startPending: true, pillCount: 0 })
  setTimeout(() => {
    if (!store.getState().startPending) return
    useAlarmStore.getState().raise(APP_ALARMS.startUnconfirmed)
    // Withdraw the request, so the machine cannot start by surprise later
    void resetSystem()
    store.setState({ startPending: false })
  }, START_CONFIRMATION_MS)
  await startProduction()
}

export const pauseBatch = pauseProduction
export const resumeBatch = resumeProduction
/** Clears a stop, a fault or a finished batch. Nothing moves. */
export const resetMachine = resetSystem

export async function cancelBatch(): Promise<void> {
  const cycle = usePillTrackingStore.getState().endCycle('cancelled')
  await resetSystem()
  if (cycle) await saveReport(cycle)
}

/** Enter auto mode. With a batch half done, the machine moves as soon as this is sent. */
export async function enterAutoMode(unfinishedBatch: 'continue' | 'discard'): Promise<void> {
  if (unfinishedBatch === 'discard') await resetSystem()
  await setAutoMode()
}

export async function saveReport(cycle: CycleData, automatic = false): Promise<void> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
  try {
    const result = await window.file.saveDialog({
      content: usePillTrackingStore.getState().exportCycleData(cycle),
      defaultFilename: `lotech_${cycle.lotNumber}_${timestamp}.csv`,
      automatic,
    })
    if (result.success) toast.success(`Reporte guardado: ${result.path}`)
    else if (!result.canceled) toast.error('No se pudo guardar el reporte')
    else if (!automatic) toast.info('Reporte no guardado. Puede exportarlo desde Lote.')
  } catch (error) {
    console.error('Error al guardar el reporte:', error)
    toast.error('No se pudo guardar el reporte')
  }
}
