import type { CoverButton } from '@renderer/components/3d/coverControls'
import { Button } from '@renderer/components/ui/button'
import { Card } from '@renderer/components/ui/card'
import { useMachine } from '@renderer/hooks/useMachine'
import { cn } from '@renderer/lib/utils'
import { pauseBatch, resumeBatch, startBatch } from '@renderer/machine/actions'
import { requestStatus, resetSystem, setAutoMode } from '@renderer/serial/serialCommands'
import { useConnectionStore } from '@renderer/store/connectionStore'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { CoverView, useCoverStore } from '@renderer/store/coverStore'
import { MachineState } from '@renderer/types'
import { BookOpen, ChevronDown, FlaskConical, Github, Play } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { BrowserSerial, SIMULATOR_PORT } from './browserSerial'
import { Faults } from './VirtualController'

const REPOSITORY_URL = 'https://github.com/JoaquinCicetti/lotech'
// The docs are published one level above the simulator.
const DOCS_URL = '../guide/simulator.html'

const DEMO_LOT_SIZE = 3
const RUN_PRESS_GAP_MS = 500
const SPEEDS = [1, 2, 4]
const COVER_VIEWS: { id: CoverView; label: string }[] = [
  { id: 'closed', label: 'Con' },
  { id: 'clear', label: 'Clara' },
  { id: 'off', label: 'Sin' },
]
const NO_FAULTS: Faults = {
  elevatorJammed: false,
  loadCellUnplugged: false,
  emergencyButton: false,
}
const FAULTS: { id: keyof Faults; label: string }[] = [
  { id: 'emergencyButton', label: 'Botón de emergencia' },
  { id: 'elevatorJammed', label: 'Trabar el elevador' },
  { id: 'loadCellUnplugged', label: 'Desconectar la balanza' },
]

interface SimulatorPanelProps {
  serial: BrowserSerial
}

/** Web-only controls for the things a visitor cannot do from the app itself. */
export const SimulatorPanel: React.FC<SimulatorPanelProps> = (props) => {
  const { serial } = props
  const isConnected = useConnectionStore((state) => state.isConnected)
  const { can, snapshot, status } = useMachine()
  // Not the whole store: this component writes the button handler into it after each render
  const coverView = useCoverStore((state) => state.view)
  const setCoverView = useCoverStore((state) => state.setView)

  const [isOpen, setIsOpen] = useState(() => window.innerWidth >= 1024)
  const [speed, setSpeed] = useState(1)
  const [faults, setFaults] = useState(NO_FAULTS)
  const lastRunPress = useRef(-Infinity)

  const changeSpeed = (value: number): void => {
    serial.setSpeed(value)
    setSpeed(value)
  }

  const changeFault = (id: keyof Faults, active: boolean): void => {
    serial.setFault(id, active)
    setFaults((current) => ({ ...current, [id]: active }))
  }

  const runDemo = async (): Promise<void> => {
    FAULTS.forEach(({ id }) => changeFault(id, false))

    if (!useConnectionStore.getState().isConnected) {
      useControllerStateStore.getState().clearForConnection()
      await serial.open({ path: SIMULATOR_PORT, baudRate: 115200 })
      const connection = useConnectionStore.getState()
      connection.setSelectedPort(SIMULATOR_PORT)
      connection.setConnectionError(null)
      connection.setLastMessageTime(Date.now())
      connection.setConnected(true)
      await requestStatus()
    }

    const machine = useControllerStateStore.getState()
    if (
      machine.machineState !== MachineState.INICIO ||
      machine.isEmergencyStopped ||
      machine.hasFault
    ) {
      await resetSystem()
    }

    await setAutoMode()

    await startBatch('DEMO', DEMO_LOT_SIZE)
  }

  const pressRun = (): void => {
    // A double click must not pause and resume
    const now = performance.now()
    if (now - lastRunPress.current < RUN_PRESS_GAP_MS) return
    lastRunPress.current = now

    if (!isConnected) void runDemo()
    else if (can.pause) void pauseBatch()
    else if (can.resume) void resumeBatch()
    else if (can.start) void startBatch('DEMO', snapshot.lotSize)
    else toast.info(status.title, { description: status.detail })
  }

  // The buttons on the cover
  useEffect(() => {
    const onButton = (button: CoverButton): void => {
      if (button === 'run') pressRun()
      else if (isConnected) changeFault('emergencyButton', !faults.emergencyButton)
    }
    useCoverStore.setState({ onButton })
  })

  const links = (
    <div className="flex gap-2">
      <Button asChild variant="ghost" size="sm" className="flex-1">
        <a href={DOCS_URL}>
          <BookOpen /> Ayuda
        </a>
      </Button>
      <Button asChild variant="ghost" size="sm" className="flex-1">
        <a href={REPOSITORY_URL}>
          <Github /> Código
        </a>
      </Button>
    </div>
  )

  if (!isConnected) {
    return (
      <Card className="bg-card fixed inset-x-4 bottom-4 z-50 mx-auto max-w-lg p-4">
        <p className="text-sm">
          <strong>Simulador en línea.</strong> Es la aplicación real de Lotech, conectada a una
          máquina simulada. No hay que instalar nada.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={runDemo} className="flex-1">
            <Play /> Probar un lote
          </Button>
          {links}
        </div>
      </Card>
    )
  }

  return (
    <Card
      className={cn(
        'bg-card absolute top-3 left-3 z-20 w-56 rounded-md shadow-lg',
        !isOpen && 'w-auto'
      )}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-sm font-medium"
      >
        <FlaskConical className="h-4 w-4" />
        Simulador
        <ChevronDown
          className={cn('ml-auto h-4 w-4 transition-transform', isOpen && 'rotate-180')}
        />
      </button>

      {isOpen && (
        <div className="space-y-3 px-3 pb-3">
          <Button size="sm" className="w-full" onClick={runDemo} disabled={can.pause || can.resume}>
            <Play /> Probar un lote
          </Button>

          <div role="group" aria-label="Velocidad">
            <p className="text-muted-foreground mb-1 text-xs">Velocidad</p>
            <div className="flex gap-1">
              {SPEEDS.map((value) => (
                <Button
                  key={value}
                  size="sm"
                  variant={speed === value ? 'default' : 'secondary'}
                  aria-pressed={speed === value}
                  onClick={() => changeSpeed(value)}
                  className="flex-1"
                >
                  {value}x
                </Button>
              ))}
            </div>
          </div>

          <div role="group" aria-label="Cubierta">
            <p className="text-muted-foreground mb-1 text-xs">Cubierta</p>
            <div className="flex gap-1">
              {COVER_VIEWS.map(({ id, label }) => (
                <Button
                  key={id}
                  size="sm"
                  variant={coverView === id ? 'default' : 'secondary'}
                  aria-pressed={coverView === id}
                  onClick={() => setCoverView(id)}
                  className="flex-1 px-1"
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <div role="group" aria-label="Provocar un problema">
            <p className="text-muted-foreground mb-1 text-xs">Provocar un problema</p>
            <div className="space-y-1">
              {FAULTS.map(({ id, label }) => (
                <Button
                  key={id}
                  size="sm"
                  variant={faults[id] ? 'destructive' : 'secondary'}
                  aria-pressed={faults[id]}
                  onClick={() => changeFault(id, !faults[id])}
                  className="w-full"
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          {links}
        </div>
      )}
    </Card>
  )
}
