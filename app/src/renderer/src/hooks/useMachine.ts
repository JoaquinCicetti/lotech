import {
  getMachineStatus,
  getPermissions,
  MachineSnapshot,
  MachineStatus,
} from '@renderer/machine/status'
import { useAlarmStore } from '@renderer/store/alarmStore'
import { useConnectionStore } from '@renderer/store/connectionStore'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { useSettingsStore } from '@renderer/store/settingsStore'
import { useUIStore } from '@renderer/store/uiStore'
import { useShallow } from 'zustand/react/shallow'

/** Everything the interface needs to know about the machine, from what it reported. */
export function useMachine(): {
  snapshot: MachineSnapshot
  status: MachineStatus
  can: ReturnType<typeof getPermissions>
} {
  const machine = useControllerStateStore(
    useShallow((s) => ({
      isSynced: s.isSynced,
      machineState: s.machineState,
      isPaused: s.isPaused,
      startPending: s.startPending,
      hasFault: s.hasFault,
      isEmergencyStopped: s.isEmergencyStopped,
      emergencyButtonHeld: s.emergencyButtonHeld,
      stopRequest: s.stopRequest,
      physicalRestrictions: s.physicalRestrictions,
      pillCount: s.pillCount,
    }))
  )
  const linkLost = useConnectionStore((s) => s.isConnected && s.connectionError !== null)
  const mode = useUIStore((s) => s.currentMode)
  const lotSize = useSettingsStore((s) => s.dosing.lotSize)
  const lastFault = useAlarmStore((s) => s.alarms.find((a) => a.severity === 'high') ?? null)

  const snapshot: MachineSnapshot = { ...machine, linkLost, mode, lotSize, lastFault }
  return { snapshot, status: getMachineStatus(snapshot), can: getPermissions(snapshot) }
}
