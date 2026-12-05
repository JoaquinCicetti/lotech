import { useMachine } from '@renderer/hooks/useMachine'
import { GrinderStatus } from '@renderer/serial/commands'
import {
  disableRestrictions,
  dispenseOnePill,
  enableRestrictions,
  tareLoadCell,
  testCapPush,
  testCapRetract,
  testDosingForward,
  testDosingStop,
  testElevatorDown,
  testElevatorStop,
  testElevatorUp,
  testGrinderOff,
  testGrinderOn,
  testTransferClose,
  testTransferOpen,
} from '@renderer/serial/serialCommands'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { ArrowDown, ArrowUp, Play, Shield, ShieldOff, Square } from 'lucide-react'
import React, { useState } from 'react'
import { ConfirmDialog } from './ConfirmDialog'
import { HoldButton } from './HoldButton'
import { Button } from './ui/button'

export const ManualPanel: React.FC = () => {
  const { snapshot, can } = useMachine()
  const sensors = useControllerStateStore((s) => s.sensorReadings)
  const isGrinding = useControllerStateStore((s) => s.hardwareStatus.grinder === GrinderStatus.ON)
  const [isConfirming, setIsConfirming] = useState(false)

  const isProtected = snapshot.physicalRestrictions
  const locked = !can.manualControls
  const grinderBlocked = isProtected && !sensors.posAlta

  return (
    <section
      aria-label="Control manual"
      className="bg-card h-full space-y-4 overflow-y-auto border-r p-4 max-lg:border-t lg:w-72"
    >
      <div>
        <h2 className="font-semibold">Control manual</h2>
        <p className="text-muted-foreground text-sm">
          Los botones con ● mueven la parte solo mientras los mantiene presionados.
        </p>
      </div>

      <Group
        title="Elevador"
        note={isProtected && isGrinding ? 'Apague el molinillo para poder bajarlo.' : undefined}
      >
        <HoldButton
          disabled={locked || (isProtected && sensors.posAlta)}
          onPress={testElevatorUp}
          onRelease={testElevatorStop}
        >
          <ArrowUp /> Subir ●
        </HoldButton>
        <HoldButton
          disabled={locked || (isProtected && (sensors.posBaja || isGrinding))}
          onPress={testElevatorDown}
          onRelease={testElevatorStop}
        >
          <ArrowDown /> Bajar ●
        </HoldButton>
      </Group>

      <Group title="Rueda dosificadora">
        <HoldButton disabled={locked} onPress={testDosingForward} onRelease={testDosingStop}>
          Girar ●
        </HoldButton>
        <Button
          variant="outline"
          size="lg"
          className="flex-1"
          disabled={locked}
          onClick={dispenseOnePill}
        >
          1 pastilla
        </Button>
      </Group>

      <Group title="Empujadores">
        <HoldButton disabled={locked} onPress={testTransferOpen} onRelease={testTransferClose}>
          Pastilla ●
        </HoldButton>
        <HoldButton disabled={locked} onPress={testCapPush} onRelease={testCapRetract}>
          Tapa ●
        </HoldButton>
      </Group>

      <Group
        title="Molinillo"
        note={grinderBlocked ? 'Suba el elevador para poder encenderlo.' : undefined}
      >
        <Button
          variant="outline"
          size="lg"
          className="flex-1"
          disabled={locked || grinderBlocked || isGrinding}
          onClick={testGrinderOn}
        >
          <Play /> Encender
        </Button>
        <Button variant="outline" size="lg" className="flex-1" onClick={testGrinderOff}>
          <Square /> Apagar
        </Button>
      </Group>

      <Group title="Balanza" note="Tare con la balanza vacía.">
        <Button
          variant="outline"
          size="lg"
          className="flex-1"
          disabled={locked}
          onClick={tareLoadCell}
        >
          Poner en cero
        </Button>
      </Group>

      <Group
        title="Protecciones"
        note={
          isProtected
            ? 'Los motores se detienen en los topes.'
            : 'Desactivadas: nada detiene a los motores en los topes.'
        }
      >
        {isProtected ? (
          <Button
            variant="outline"
            size="lg"
            className="flex-1"
            disabled={locked}
            onClick={() => setIsConfirming(true)}
          >
            <ShieldOff /> Desactivar…
          </Button>
        ) : (
          <Button size="lg" className="flex-1" onClick={enableRestrictions}>
            <Shield /> Activar protecciones
          </Button>
        )}
      </Group>

      <ConfirmDialog
        open={isConfirming}
        onClose={() => setIsConfirming(false)}
        title="¿Desactivar las protecciones?"
        description="El elevador no se detendrá en los topes y el molinillo podrá arrancar con la cuchilla al descubierto. Solo para mantenimiento. Se activan de nuevo al pasar a Auto."
        actions={[{ label: 'Desactivar protecciones', onSelect: () => void disableRestrictions() }]}
      />
    </section>
  )
}

interface GroupProps {
  title: string
  note?: string
  children: React.ReactNode
}

const Group: React.FC<GroupProps> = ({ title, note, children }) => (
  <div role="group" aria-label={title} className="space-y-1.5">
    <h3 className="text-sm font-medium">{title}</h3>
    <div className="flex gap-2">{children}</div>
    {note && <p className="text-muted-foreground text-xs">{note}</p>}
  </div>
)
