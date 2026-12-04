import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { CameraSelector } from './components/3d/CameraSelector'
import { Scene3D } from './components/3d/Scene3D'
import { ConnectionOverlay } from './components/ConnectionOverlay'
import { Console } from './components/Console'
import { ControlBar } from './components/ControlBar'
import { Fold } from './components/Fold'
import { Header } from './components/Header'
import { ManualPanel } from './components/ManualPanel'
import { AlarmPanel } from './components/panels/AlarmPanel'
import { SettingsPanel } from './components/panels/SettingsPanel'
import { ReadingsRail } from './components/ReadingsRail'
import { SidePanel } from './components/SidePanel'
import { StatusBanner } from './components/StatusBanner'
import { Toaster } from './components/ui/toaster'
import { useMachine } from './hooks/useMachine'
import { useTheme } from './hooks/useTheme'
import { cn } from './lib/utils'
import { useSerialConnection } from './serial'
import { useCameraStore } from './store/cameraStore'
import { useConnectionStore } from './store/connectionStore'
import { useControllerStateStore } from './store/controllerStateStore'
import { usePillTrackingStore } from './store/pillTrackingStore'
import { useUIStore } from './store/uiStore'
import { AppMode } from './types'

const PORT_POLL_MS = 3000

interface AppProps {
  /** Extra controls over the 3D view. The web simulator uses this. */
  sceneOverlay?: React.ReactNode
}

function App({ sceneOverlay }: AppProps): React.JSX.Element {
  useTheme()

  const { ports, selectedPort, setPorts, setSelectedPort } = useConnectionStore()
  const { machineState, pillCount, currentWeight, sensorReadings, hardwareStatus } =
    useControllerStateStore()
  const { openPanel, closePanel, currentMode } = useUIStore()
  const { connect, disconnect, sendCommand, isConnected, connectionError } = useSerialConnection()
  const { recoverFromStorage } = usePillTrackingStore()
  const { setPreset } = useCameraStore()
  const { linkLost } = useMachine().snapshot
  const frameRef = useRef<HTMLDivElement>(null)

  const handleDisconnect = async (): Promise<void> => {
    await disconnect()
    closePanel()
  }
  const reconnect = async (): Promise<void> => {
    await window.serial.close(selectedPort)
    await connect()
  }

  // Animate camera to isometric when connecting, back to free when disconnecting
  useEffect(() => {
    setPreset(isConnected ? 'isometric' : 'free')
  }, [isConnected, setPreset])

  // Keep looking for ports, so the cable can be plugged in after opening the app
  useEffect(() => {
    if (isConnected) return
    const refresh = (): void => {
      window.serial
        .list()
        .then(setPorts)
        .catch((error) => console.error('Error al listar puertos:', error))
    }
    refresh()
    const interval = setInterval(refresh, PORT_POLL_MS)
    return () => clearInterval(interval)
  }, [isConnected, setPorts])

  useEffect(() => {
    // Small delay to ensure store is hydrated from localStorage
    const timer = setTimeout(() => {
      const state = usePillTrackingStore.getState()
      if (!state.currentCycle || state.hasRecoveredData) return
      recoverFromStorage()
      toast.info(
        `Se recuperó el lote "${state.currentCycle.lotNumber}", con ${state.currentCycle.totalPills} pastillas.`
      )
    }, 100)
    return () => clearTimeout(timer)
  }, [recoverFromStorage])

  const sceneFilter = !isConnected
    ? 'blur(8px) brightness(0.65)'
    : linkLost
      ? 'grayscale(1) brightness(0.45)'
      : undefined

  return (
    <div className="bg-background fixed inset-0 isolate flex flex-col overflow-hidden">
      {/* Behind everything and always the size of the window. See ViewFrame. */}
      <div
        // Isolated, so the labels drawn on the 3D view stay below the panels
        className="absolute inset-0 isolate -z-10 transition-[filter] duration-700"
        style={{ filter: sceneFilter }}
      >
        <Scene3D
          frameRef={frameRef}
          isConnected={isConnected}
          systemStatus={{
            state: machineState,
            pillCount,
            weight: currentWeight,
            sensors: sensorReadings,
            hardware: hardwareStatus,
          }}
        />
      </div>

      {isConnected && (
        <>
          <Header />
          <StatusBanner onReconnect={reconnect} />
        </>
      )}

      <main className="pointer-events-none relative flex min-h-0 flex-1 flex-col lg:flex-row [&>*]:pointer-events-auto">
        <Fold
          open={isConnected && currentMode === AppMode.MANUAL}
          sidewaysFrom="lg"
          className="shrink-0 max-lg:max-h-[40%]"
        >
          <ManualPanel />
        </Fold>

        <div
          ref={frameRef}
          // Lets the mouse through to the 3D view, except on what is drawn over it
          className={cn(
            'pointer-events-none! relative min-h-0 min-w-0 flex-1 max-lg:order-first [&>*]:pointer-events-auto',
            // On a phone the view is small, so let panels cover the readings too
            openPanel && 'max-lg:static'
          )}
        >
          {isConnected && linkLost && (
            <p className="bg-card absolute top-1/2 left-1/2 z-10 -translate-x-1/2 rounded-md border px-4 py-2 font-semibold">
              Última posición conocida
            </p>
          )}
          {isConnected && <CameraSelector />}
          {sceneOverlay}

          {isConnected && openPanel === 'alarms' && (
            <SidePanel title="Alarmas" onClose={closePanel}>
              <AlarmPanel />
            </SidePanel>
          )}
          {isConnected && openPanel === 'settings' && (
            <SidePanel title="Configuración" onClose={closePanel}>
              <SettingsPanel onDisconnect={handleDisconnect} />
            </SidePanel>
          )}
          {isConnected && openPanel === 'log' && (
            <SidePanel title="Registro técnico" onClose={closePanel}>
              <Console onSendCommand={sendCommand} />
            </SidePanel>
          )}
        </div>

        {isConnected && <ReadingsRail />}

        {!isConnected && (
          <ConnectionOverlay
            ports={ports}
            selected={selectedPort}
            onSelectPort={setSelectedPort}
            onConnect={connect}
            error={connectionError}
            isConnected={isConnected}
          />
        )}
      </main>

      {isConnected && <ControlBar />}
      <Toaster />
    </div>
  )
}

export default App
