import { useMachine } from '@renderer/hooks/useMachine'
import { cn } from '@renderer/lib/utils'
import { saveReport } from '@renderer/machine/actions'
import {
  CapStatus,
  DosingStatus,
  ElevatorStatus,
  GrinderStatus,
  TransferStatus,
} from '@renderer/serial/commands'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { usePillTrackingStore } from '@renderer/store/pillTrackingStore'
import { useSettingsStore } from '@renderer/store/settingsStore'
import { AppMode, MachineState } from '@renderer/types'
import { Download } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { Button } from './ui/button'
import { Progress } from './ui/progress'

/** The numbers and part states an operator checks, always in the same place. */
export const ReadingsRail: React.FC = () => {
  const { snapshot } = useMachine()
  const isStale = snapshot.linkLost || !snapshot.isSynced

  return (
    <aside
      aria-label="Lecturas"
      className="bg-card grid shrink-0 grid-cols-2 content-start gap-x-4 gap-y-3 overflow-y-auto border-l p-3 max-lg:max-h-[25%] max-lg:border-t lg:w-72 lg:grid-cols-1 lg:gap-y-4 lg:px-4"
    >
      <BatchReading lotSize={snapshot.lotSize} isStale={isStale} />
      <WeightReading isStale={isStale} />
      <PartStates isStale={isStale} />
      <ExportButton />
    </aside>
  )
}

const NO_DATA = '—'

const Title: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="text-muted-foreground text-sm font-medium">{children}</h2>
)

const BatchReading: React.FC<{ lotSize: number; isStale: boolean }> = ({ lotSize, isStale }) => {
  const pillCount = useControllerStateStore((s) => s.pillCount)
  const cycle = usePillTrackingStore((s) => s.currentCycle)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (!cycle) return
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [cycle])

  const seconds = cycle ? Math.max(0, Math.floor((now - cycle.startTime) / 1000)) : 0
  const duration = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

  return (
    <section className="space-y-1">
      <div className="flex items-baseline justify-between gap-2">
        <Title>{cycle ? `Lote ${cycle.lotNumber}` : 'Lote'}</Title>
        {cycle && (
          <p className="text-muted-foreground text-sm tabular-nums" title="Duración">
            {duration}
          </p>
        )}
      </div>
      <p className="tabular-nums">
        <span className="text-3xl font-semibold lg:text-4xl">{isStale ? NO_DATA : pillCount}</span>
        <span className="text-muted-foreground"> de {lotSize} pastillas</span>
      </p>
      <Progress value={(pillCount / lotSize) * 100} aria-label="Avance del lote" />
    </section>
  )
}

const ExportButton: React.FC = () => {
  const cycle = usePillTrackingStore((s) => s.currentCycle)
  const last = usePillTrackingStore((s) => s.completedCycles.at(-1))
  const exportable = cycle ?? last
  if (!exportable) return null

  return (
    <Button
      variant="outline"
      className="col-span-full max-w-full justify-self-start"
      onClick={() => void saveReport(exportable)}
    >
      <Download />
      <span className="truncate">
        {cycle ? 'Exportar hasta ahora' : `Exportar lote ${exportable.lotNumber}`}
      </span>
    </Button>
  )
}

const WeightReading: React.FC<{ isStale: boolean }> = ({ isStale }) => {
  const { snapshot } = useMachine()
  const weight = useControllerStateStore((s) => s.currentWeight)
  const filter = useSettingsStore((s) => s.weightFilter)
  // The controller only weighs at these moments. The rest of the time this is the past.
  const isLive = snapshot.mode === AppMode.MANUAL || snapshot.machineState === MachineState.PESAJE

  return (
    <section className="space-y-1">
      <Title>{isLive ? 'Peso' : 'Último peso'}</Title>
      <p className="tabular-nums">
        <span
          className={cn('text-3xl font-semibold lg:text-4xl', !isLive && 'text-muted-foreground')}
        >
          {isStale ? NO_DATA : weight.toFixed(3)}
        </span>
        <span className="text-muted-foreground"> g</span>
      </p>
      <p className="text-muted-foreground text-xs">
        Objetivo {filter.targetWeight.toFixed(2)} g.
        {filter.compressionFactor > 1 && ' Valor ajustado, no es la medición directa.'}
      </p>
    </section>
  )
}

const PartStates: React.FC<{ isStale: boolean }> = ({ isStale }) => {
  const hardware = useControllerStateStore((s) => s.hardwareStatus)
  const sensors = useControllerStateStore((s) => s.sensorReadings)
  const isProtected = useControllerStateStore((s) => s.physicalRestrictions)

  const position = sensors.posAlta ? 'Arriba' : sensors.posBaja ? 'Abajo' : 'Entre topes'
  const elevator =
    hardware.elevator === ElevatorStatus.MOVING_UP
      ? 'Subiendo'
      : hardware.elevator === ElevatorStatus.MOVING_DOWN
        ? 'Bajando'
        : position
  const isDosing = hardware.dosing !== DosingStatus.IDLE && hardware.dosing !== DosingStatus.STOPPED

  const parts: [name: string, value: string, isMoving: boolean][] = [
    ['Elevador', elevator, elevator === 'Subiendo' || elevator === 'Bajando'],
    ['Rueda', isDosing ? 'Girando' : 'Quieta', isDosing],
    [
      'Empuja pastilla',
      hardware.transfer === TransferStatus.OPEN ? 'Empujando' : 'En reposo',
      hardware.transfer === TransferStatus.OPEN,
    ],
    [
      'Molinillo',
      hardware.grinder === GrinderStatus.ON ? 'Encendido' : 'Apagado',
      hardware.grinder === GrinderStatus.ON,
    ],
    [
      'Empuja tapa',
      hardware.cap === CapStatus.PUSHED ? 'Empujando' : 'En reposo',
      hardware.cap === CapStatus.PUSHED,
    ],
  ]

  return (
    <section className="col-span-full space-y-1">
      <Title>Partes</Title>
      <dl className="grid text-sm max-lg:grid-cols-2 max-lg:gap-x-4 lg:divide-y">
        {parts.map(([name, value, isMoving]) => (
          <div key={name} className="flex items-center justify-between gap-2 py-1 lg:py-1.5">
            <dt>{name}</dt>
            <dd
              className={cn(
                'flex items-center gap-1.5',
                isMoving && !isStale ? 'font-semibold' : 'text-muted-foreground'
              )}
            >
              {isMoving && !isStale && <span className="bg-ok size-2.5 rounded-full" aria-hidden />}
              {isStale ? NO_DATA : value}
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-2 py-1 lg:py-1.5">
          <dt>Protecciones</dt>
          <dd
            className={cn(
              isStale || isProtected
                ? 'text-muted-foreground'
                : 'bg-warning text-warning-foreground rounded px-1.5 font-semibold'
            )}
          >
            {isStale ? NO_DATA : isProtected ? 'Activas' : 'Desactivadas'}
          </dd>
        </div>
      </dl>
    </section>
  )
}
