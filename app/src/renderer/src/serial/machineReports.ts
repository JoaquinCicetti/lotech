import { isValidMachineState } from '@renderer/constants/states'
import { APP_ALARMS, getAlarm, getRejection } from '@renderer/machine/alarms'
import { isMidBatch } from '@renderer/machine/status'
import { useAlarmStore } from '@renderer/store/alarmStore'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { usePillTrackingStore } from '@renderer/store/pillTrackingStore'
import { useUIStore } from '@renderer/store/uiStore'
import { AppMode, MachineState } from '@renderer/types'
import { toast } from 'sonner'

/**
 * Applies the messages that say what the machine is doing. The interface follows
 * these reports and not the operator's clicks, so it cannot claim something the
 * controller never did.
 */
export function applyMachineReport(rawLine: string): void {
  const line = rawLine.trim()
  const store = useControllerStateStore
  const { raise } = useAlarmStore.getState()

  const alarm = getAlarm(line)
  if (alarm) raise(alarm)
  const rejection = getRejection(line)
  if (rejection) toast.warning(rejection)

  if (line.startsWith('LOTECH Controller')) return handleRestart()

  // Older firmware does not send the last two fields
  const status =
    /^STATUS:MODE:(AUTO|MANUAL),STATE:(\w+),PILLS:(\d+)(?:,PAUSED:([01]),EMERGENCY:([01]))?/.exec(
      line
    )
  if (status) {
    useUIStore.getState().setMode(status[1] === 'AUTO' ? AppMode.AUTO : AppMode.MANUAL)
    applyState(status[2])
    store.setState({
      isSynced: true,
      pillCount: Number(status[3]),
      ...(status[4] && { isPaused: status[4] === '1' }),
      // A stop sent from the app is not an emergency for the controller, so 0 clears nothing
      ...(status[5] === '1' && { isEmergencyStopped: true }),
    })
    return
  }

  const restrictions = /^RESTRICTIONS:(ON|ENABLED|OFF|DISABLED)$|^HB:.*,R:(ON|OFF)$/.exec(line)
  if (restrictions) {
    const value = restrictions[1] ?? restrictions[2]
    store.setState({ physicalRestrictions: value === 'ON' || value === 'ENABLED' })
  }

  const state = /^(?:STATE:|HB:)(\w+)/.exec(line)
  if (state) return applyState(state[1])

  switch (line) {
    case 'MODE:AUTO':
      return useUIStore.getState().setMode(AppMode.AUTO)
    case 'MODE:MANUAL':
      store.setState({ startPending: false })
      return useUIStore.getState().setMode(AppMode.MANUAL)
    case 'PAUSED:1':
      return store.setState({ isPaused: true })
    case 'PAUSED:0':
      return store.setState({ isPaused: false })
    case 'EMERGENCY:STOPPED':
      return store.setState({ stopRequest: 'none', isEmergencyStopped: true, isPaused: false })
    case 'EMERGENCY:BUTTON_PRESSED':
    case 'EMERGENCY:INITIAL_STATE:PRESSED':
      raise(APP_ALARMS.emergencyButton)
      return store.setState({
        isEmergencyStopped: true,
        emergencyButtonHeld: true,
        startPending: false,
      })
    case 'EMERGENCY:BLOCKED_START':
      return store.setState({ isEmergencyStopped: true, startPending: false })
    case 'ERROR:RESET_BLOCKED_BUTTON_PRESSED':
      return store.setState({ isEmergencyStopped: true, emergencyButtonHeld: true })
    case 'EMERGENCY:BUTTON_RELEASED':
    case 'EMERGENCY:INITIAL_STATE:NOT_PRESSED':
      return store.setState({ emergencyButtonHeld: false })
    case 'SYSTEM:RESET_COMPLETE': {
      const { hasFault, isEmergencyStopped } = store.getState()
      usePillTrackingStore
        .getState()
        .endCycle(hasFault ? 'fault' : isEmergencyStopped ? 'stopped' : 'cancelled')
      return store.getState().resetState()
    }
  }
}

/** The controller prints its name when it powers up. It does not remember a batch. */
function handleRestart(): void {
  const store = useControllerStateStore
  const { isSynced, machineState } = store.getState()
  const batch = usePillTrackingStore.getState().endCycle('fault')
  if (batch || (isSynced && isMidBatch(machineState))) {
    useAlarmStore.getState().raise(APP_ALARMS.controllerRestarted)
  }
  // Ask again for everything, as after connecting
  store.getState().clearForConnection()
}

function applyState(state: string): void {
  const store = useControllerStateStore
  if (state === 'ERROR') {
    store.setState({ hasFault: true, isPaused: false, startPending: false })
  } else if (isValidMachineState(state)) {
    store.setState({
      machineState: state,
      hasFault: false,
      ...(state !== MachineState.INICIO && { startPending: false }),
    })
  }
}
