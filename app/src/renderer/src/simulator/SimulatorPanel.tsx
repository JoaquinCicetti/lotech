import { Button } from '@renderer/components/ui/button'
import { Card } from '@renderer/components/ui/card'
import { useMachine } from '@renderer/hooks/useMachine'
import { cn } from '@renderer/lib/utils'
import { startBatch } from '@renderer/machine/actions'
import { requestStatus, resetSystem, setAutoMode } from '@renderer/serial/serialCommands'
import { useConnectionStore } from '@renderer/store/connectionStore'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { MachineState } from '@renderer/types'
import { BookOpen, ChevronDown, FlaskConical, Github, Play } from 'lucide-react'
import React, { useState } from 'react'
import { BrowserSerial, SIMULATOR_PORT } from './browserSerial'
import { Faults } from './VirtualController'

const REPOSITORY_URL = 'https://github.com/JoaquinCicetti/lotech'
// The docs are published one level above the simulator.
const DOCS_URL = '../guide/simulator.html'

const DEMO_LOT_SIZE = 3
const SPEEDS = [1, 2, 4]
const NO_FAULTS: Faults = {
  elevatorJammed: false,
  loadCellUnplugged: false,
  emergencyButton: false,
}
const FAULTS: { id: keyof Faults; label: string }[] = [
  { id: 'emergencyButton', label: 'Hold emergency button' },
  { id: 'elevatorJammed', label: 'Jam the elevator' },
  { id: 'loadCellUnplugged', label: 'Unplug the load cell' },
]

interface SimulatorPanelProps {
  serial: BrowserSerial
}

/** Web-only controls for the things a visitor cannot do from the app itself. */
export const SimulatorPanel: React.FC<SimulatorPanelProps> = (props) => {
  const { serial } = props
  const isConnected = useConnectionStore((state) => state.isConnected)
  const { can } = useMachine()

  const [isOpen, setIsOpen] = useState(() => window.innerWidth >= 1024)
  const [speed, setSpeed] = useState(1)
  const [faults, setFaults] = useState(NO_FAULTS)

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

  const links = (
    <div className="flex gap-2">
      <Button asChild variant="ghost" size="sm" className="flex-1">
        <a href={DOCS_URL}>
          <BookOpen /> Docs
        </a>
      </Button>
      <Button asChild variant="ghost" size="sm" className="flex-1">
        <a href={REPOSITORY_URL}>
          <Github /> Source
        </a>
      </Button>
    </div>
  )

  if (!isConnected) {
    return (
      <Card lang="en" className="bg-card fixed inset-x-4 bottom-4 z-50 mx-auto max-w-lg p-4">
        <p className="text-sm">
          <strong>Online simulator.</strong> This is the real Lotech app, connected to a simulated
          machine. Nothing to install, and no hardware involved.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={runDemo} className="flex-1">
            <Play /> Run a demo batch
          </Button>
          {links}
        </div>
      </Card>
    )
  }

  return (
    <Card
      lang="en"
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
        Simulator
        <ChevronDown
          className={cn('ml-auto h-4 w-4 transition-transform', isOpen && 'rotate-180')}
        />
      </button>

      {isOpen && (
        <div className="space-y-3 px-3 pb-3">
          <Button size="sm" className="w-full" onClick={runDemo} disabled={can.pause || can.resume}>
            <Play /> Run a demo batch
          </Button>

          <div role="group" aria-label="Speed">
            <p className="text-muted-foreground mb-1 text-xs">Speed</p>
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

          <div role="group" aria-label="Cause a problem">
            <p className="text-muted-foreground mb-1 text-xs">Cause a problem</p>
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
