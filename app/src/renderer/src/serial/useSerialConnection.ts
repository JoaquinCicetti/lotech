import { saveReport } from '@renderer/machine/actions'
import { APP_ALARMS } from '@renderer/machine/alarms'
import { LINK_TIMEOUT_MS } from '@renderer/machine/status'
import { useAlarmStore } from '@renderer/store/alarmStore'
import { useConnectionStore } from '@renderer/store/connectionStore'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { usePillTrackingStore } from '@renderer/store/pillTrackingStore'
import { useSettingsStore } from '@renderer/store/settingsStore'
import { MachineState } from '@renderer/types'
import { useCallback, useEffect, useRef } from 'react'
import { StatusCommand } from './commands'
import { applyMachineReport } from './machineReports'
import { SerialMessageParser } from './parser'

interface UseSerialConnectionReturn {
  connect: () => Promise<void>
  disconnect: () => Promise<void>
  sendCommand: (cmd: string) => Promise<void>
  isConnected: boolean
  connectionError: string | null
}

// Helper function to filter weight readings with compression
function filterWeight(
  rawWeight: number,
  filterSettings: {
    targetWeight: number
    tolerance: number
    zeroThreshold: number
    compressionFactor: number
  }
): number {
  const { targetWeight, tolerance, zeroThreshold, compressionFactor } = filterSettings

  // If close to zero, return exactly zero
  if (Math.abs(rawWeight) < zeroThreshold) {
    return 0
  }

  // If close to target weight (within tolerance), apply compression towards target
  if (Math.abs(rawWeight - targetWeight) <= tolerance) {
    // Compress the difference towards target
    // Formula: compressed = target - (target - rawWeight) / compressionFactor
    // Example: target=1.0, raw=0.8, factor=5 → 1.0 - (1.0-0.8)/5 = 1.0 - 0.04 = 0.96
    const difference = targetWeight - rawWeight
    const compressedDifference = difference / compressionFactor
    const compressedValue = targetWeight - compressedDifference

    return Math.round(compressedValue * 1000) / 1000
  }

  // Outside target range - clamp to nearest (0 or target)
  const distanceToZero = Math.abs(rawWeight)
  const distanceToTarget = Math.abs(rawWeight - targetWeight)
  return distanceToZero < distanceToTarget ? 0 : targetWeight
}

export function useSerialConnection(): UseSerialConnectionReturn {
  const {
    selectedPort,
    isConnected,
    connectionError,
    setConnected,
    setConnectionError,
    setLastMessageTime,
    addSerialData,
    clearSerialData,
  } = useConnectionStore()

  const { updateFromSystemStatus, clearForConnection } = useControllerStateStore()
  const { setDelays, setDosing, setElevator, setTimeouts } = useSettingsStore()
  const hasReceivedFirstMessage = useRef(false)

  // Weight collection buffer for filtering/averaging during weighing
  const weightBuffer = useRef(new Map<number, number[]>())

  const sendCommand = useCallback(
    async (cmd: string): Promise<void> => {
      if (!selectedPort || !cmd) return
      try {
        await window.serial.write({ path: selectedPort, data: cmd + '\n' })
        addSerialData(`> ${cmd}`)
      } catch (error) {
        console.error('Error al enviar comando:', error)
      }
    },
    [selectedPort, addSerialData]
  )

  const connect = useCallback(async (): Promise<void> => {
    if (!selectedPort) return
    try {
      // Nothing is known about the machine until it answers
      clearForConnection()
      hasReceivedFirstMessage.current = false
      setConnectionError(null)
      setLastMessageTime(Date.now())
      const success = await window.serial.open({ path: selectedPort, baudRate: 115200 })
      setConnected(success)
    } catch (error) {
      console.error('Error al conectar:', error)
      // Electron puts the name of the IPC call in front of the reason
      const reason = error instanceof Error ? error.message : String(error)
      const detail = reason.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
      setConnectionError(`No se pudo abrir el puerto: ${detail}`)
      setConnected(false)
    }
  }, [selectedPort, setConnected, setConnectionError, setLastMessageTime, clearForConnection])

  const disconnect = useCallback(async (): Promise<void> => {
    if (!selectedPort) return
    try {
      await window.serial.close(selectedPort)
      setConnected(false)
      clearSerialData()
      setConnectionError(null)

      // Clear autoconnect settings when manually disconnecting
      localStorage.removeItem('lotech_autoconnect_port')
      localStorage.removeItem('lotech_autoconnect_enabled')
    } catch (error) {
      console.error('Error al desconectar:', error)
    }
  }, [selectedPort, setConnected, clearSerialData, setConnectionError])

  // Handle serial data and errors
  useEffect(() => {
    const handleData = async ({ line }: { path: string; line: string }) => {
      // Update connection health. After a gap, the machine may be doing something else.
      if (useConnectionStore.getState().connectionError !== null) {
        useControllerStateStore.setState({ isSynced: false })
      }
      setLastMessageTime(Date.now())
      setConnectionError(null)
      addSerialData(line)

      applyMachineReport(line)

      // A new batch must not inherit readings from one that was stopped
      if (line === 'STATE:ASCENSOR') weightBuffer.current.clear()

      // It may have restarted with other settings than the ones on screen
      if (line.startsWith('LOTECH Controller')) hasReceivedFirstMessage.current = false

      // On first message from controller, request settings
      if (!hasReceivedFirstMessage.current && line.trim().length > 0) {
        hasReceivedFirstMessage.current = true
        // Give controller a moment to stabilize
        setTimeout(async () => {
          const { selectedPort } = useConnectionStore.getState()
          if (selectedPort) {
            await window.serial.write({ path: selectedPort, data: StatusCommand.GET_DELAYS + '\n' })

            setTimeout(() => {
              window.serial.write({ path: selectedPort, data: StatusCommand.GET_DOSING + '\n' })
              setTimeout(() => {
                window.serial.write({ path: selectedPort, data: StatusCommand.GET_ELEVATOR + '\n' })
                setTimeout(() => {
                  window.serial.write({
                    path: selectedPort,
                    data: StatusCommand.GET_TIMEOUTS + '\n',
                  })
                }, 300)
              }, 200)
            }, 100)
          }
        }, 200)
      }

      // Parse delays
      const delays = SerialMessageParser.parseDelays(line)
      if (delays) {
        // Only update values that were actually received
        const currentDelays = useSettingsStore.getState().delays
        const newDelays = {
          settle: delays.settle ?? currentDelays.settle,
          weight: delays.weight ?? currentDelays.weight,
          transfer: delays.transfer ?? currentDelays.transfer,
          grind: delays.grind ?? currentDelays.grind,
          cap: delays.cap ?? currentDelays.cap,
          elevUp: delays.elevUp ?? currentDelays.elevUp, // Now properly mapped to camelCase
          elevDown: delays.elevDown ?? currentDelays.elevDown, // Now properly mapped to camelCase
        }
        setDelays(newDelays)
        return
      }

      // Parse dosing
      const dosing = SerialMessageParser.parseDosing(line)
      if (dosing) {
        // Only update if we got valid values, don't overwrite with 0
        const currentDosing = useSettingsStore.getState().dosing
        const newDosing = {
          // Divide wheelDivisions by 2 when receiving from device (device stores 2x the UI value)
          wheelDivisions: dosing.divisions ? dosing.divisions / 2 : currentDosing.wheelDivisions,
          lotSize: dosing.lot_size ?? currentDosing.lotSize,
          motorSpeed: dosing.motor_speed ? dosing.motor_speed / 400 : currentDosing.motorSpeed, // Convert steps/sec to rad/sec (approx)
        }
        setDosing(newDosing)
        return
      }

      // Parse elevator settings
      const elevator = SerialMessageParser.parseElevator(line)
      if (elevator) {
        // Only update if we got valid values
        const currentElevator = useSettingsStore.getState().elevator
        const newElevator = {
          speed: elevator.speed ?? currentElevator.speed,
          minSpeed: elevator.min_speed ?? currentElevator.minSpeed,
          maxSpeed: elevator.max_speed ?? currentElevator.maxSpeed,
        }
        setElevator(newElevator)
        return
      }

      // Parse timeout settings
      const timeouts = SerialMessageParser.parseTimeouts(line)
      if (timeouts) {
        // Only update if we got valid values
        const currentTimeouts = useSettingsStore.getState().timeouts
        const newTimeouts = {
          transferMax: timeouts.transfer_max ?? currentTimeouts.transferMax,
          capMax: timeouts.cap_max ?? currentTimeouts.capMax,
          grinderMax: timeouts.grinder_max ?? currentTimeouts.grinderMax,
        }
        setTimeouts(newTimeouts)
        return
      }

      if (line.startsWith('CYCLE:COMPLETE')) {
        const cycle = usePillTrackingStore.getState().endCycle('completed')
        if (cycle) void saveReport(cycle, true)
        return
      }

      // Parse system status
      try {
        const currentStatus = useControllerStateStore.getState()
        const calibrationFactor = useSettingsStore.getState().loadCell.calibrationFactor
        const weightFilterSettings = useSettingsStore.getState().weightFilter
        const statusUpdate = SerialMessageParser.parseMessage(
          line,
          {
            state: currentStatus.machineState,
            pillCount: currentStatus.pillCount,
            weight: currentStatus.currentWeight,
            sensors: currentStatus.sensorReadings,
            hardware: currentStatus.hardwareStatus,
          },
          calibrationFactor
        )

        if (statusUpdate) {
          // Apply weight filtering if weight is present
          if (statusUpdate.weight !== undefined) {
            statusUpdate.weight = filterWeight(statusUpdate.weight, weightFilterSettings)
          }
          // Collect weight readings during weighing state
          const isWeighing = currentStatus.machineState === MachineState.PESAJE
          if (isWeighing && statusUpdate.weight !== undefined && statusUpdate.weight > 0) {
            // Add to weight collection buffer
            if (!weightBuffer.current.has(currentStatus.pillCount)) {
              weightBuffer.current.set(currentStatus.pillCount, [])
            }
            weightBuffer.current.get(currentStatus.pillCount)!.push(statusUpdate.weight)
          }

          // Track pill when counter increments (after transfer completes)
          // IMPORTANT: Check BEFORE updating state!
          const trackingStore = usePillTrackingStore.getState()
          if (trackingStore.isTracking && statusUpdate.pillCount !== undefined) {
            const currentPillCount = currentStatus.pillCount // Use OLD state before update

            // Pill counter increased - record the pill with filtered average
            if (statusUpdate.pillCount > currentPillCount) {
              let finalWeight = currentStatus.currentWeight || 0

              // Get collected weights for this pill
              const weights = weightBuffer.current.get(currentPillCount) || []

              if (weights.length > 0) {
                // Filter extremes and calculate average
                const sorted = [...weights].sort((a, b) => a - b)
                // Remove top and bottom 10% if we have enough samples
                const trimCount = weights.length > 10 ? Math.floor(weights.length * 0.1) : 0
                const trimmed = sorted.slice(trimCount, sorted.length - trimCount)

                // Calculate average
                finalWeight = trimmed.reduce((sum, w) => sum + w, 0) / trimmed.length
              }

              // Clear buffer for this pill
              weightBuffer.current.delete(currentPillCount)

              // Convert from grams to milligrams for recording
              trackingStore.recordPillWeight(finalWeight * 1000)
            }
          }

          // NOW update the state after we've checked for pill increment
          updateFromSystemStatus(statusUpdate)
        }
      } catch (error) {
        console.error('Error parsing message:', error, 'Line:', line)
      }
    }

    const loseLink = (reason: string): void => {
      const { connectionError } = useConnectionStore.getState()
      if (connectionError !== null) return
      setConnectionError(reason)
      useAlarmStore.getState().raise(APP_ALARMS.linkLost)
    }

    const handleError = ({ path, error }: { path: string; error: string }) => {
      console.error(`Serial error on ${path}:`, error)
      addSerialData(`ERROR: ${error}`)
      if (useControllerStateStore.getState().isSynced) {
        loseLink(error)
      } else {
        // The port never worked, so go back to choosing one
        setConnected(false)
        setConnectionError(`No se pudo abrir el puerto: ${error}`)
      }
    }

    const removeDataListener = window.serial.onData(handleData)
    const removeErrorListener = window.serial.onError(handleError)

    // Connection health monitoring
    const healthCheckInterval = setInterval(() => {
      const { isConnected, lastMessageTime, selectedPort } = useConnectionStore.getState()
      if (!isConnected) return
      if (Date.now() - lastMessageTime > LINK_TIMEOUT_MS) {
        loseLink('Sin datos de la máquina')
      }
      // Ask what the machine is doing until it answers. It may already be running.
      if (!useControllerStateStore.getState().isSynced) {
        window.serial
          .write({ path: selectedPort, data: StatusCommand.STATUS + '\n' })
          .catch((error) => console.error('Error al consultar estado:', error))
      }
    }, 1000)

    return () => {
      removeDataListener?.()
      removeErrorListener?.()
      clearInterval(healthCheckInterval)
    }
  }, [
    setLastMessageTime,
    setConnectionError,
    addSerialData,
    setDelays,
    setDosing,
    setElevator,
    setTimeouts,
    updateFromSystemStatus,
    setConnected,
  ])

  return {
    connect,
    disconnect,
    sendCommand,
    isConnected,
    connectionError,
  }
}
