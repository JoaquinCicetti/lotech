import { useMachine } from '@renderer/hooks/useMachine'
import { cn } from '@renderer/lib/utils'
import { enterAutoMode } from '@renderer/machine/actions'
import { isMidBatch } from '@renderer/machine/status'
import { setManualMode } from '@renderer/serial/serialCommands'
import { AppMode, MachineState } from '@renderer/types'
import { Hand, Zap } from 'lucide-react'
import React, { useState } from 'react'
import { ConfirmDialog } from './ConfirmDialog'

const MODES = [
  { id: AppMode.MANUAL, label: 'Manual', Icon: Hand },
  { id: AppMode.AUTO, label: 'Auto', Icon: Zap },
]

export const ModeSelector: React.FC = () => {
  const { snapshot, can } = useMachine()
  const { mode, machineState, isPaused, hasFault } = snapshot
  const [asking, setAsking] = useState<AppMode | null>(null)
  const isUnfinished = isMidBatch(machineState) && !hasFault

  const requestMode = (next: AppMode): void => {
    if (next === mode) return
    if (isUnfinished) return setAsking(next)
    if (next === AppMode.MANUAL) void setManualMode()
    else void enterAutoMode(machineState === MachineState.INICIO ? 'continue' : 'discard')
  }

  return (
    <div
      role="group"
      aria-label="Modo"
      className="bg-muted relative grid grid-cols-2 rounded-lg p-1"
    >
      <span
        aria-hidden
        className={cn(
          'bg-foreground absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-md transition-transform duration-300 ease-out',
          mode === AppMode.AUTO && 'translate-x-full'
        )}
      />
      {MODES.map(({ id, label, Icon }) => (
        <button
          key={id}
          aria-pressed={mode === id}
          // A fault is cleared in the mode it happened in, or by hand
          disabled={!can.changeMode || (hasFault && id === AppMode.AUTO)}
          onClick={() => requestMode(id)}
          className={cn(
            'focus-visible:ring-foreground relative flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed',
            mode === id ? 'text-background' : 'disabled:opacity-50'
          )}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}

      <ConfirmDialog
        open={asking === AppMode.MANUAL}
        onClose={() => setAsking(null)}
        title="¿Pasar a Manual con un lote en curso?"
        description="La máquina se detiene donde está. El lote queda sin terminar, y podrá continuarlo o descartarlo al volver a Auto."
        actions={[{ label: 'Detener y pasar a Manual', onSelect: () => void setManualMode() }]}
      />
      <ConfirmDialog
        open={asking === AppMode.AUTO}
        onClose={() => setAsking(null)}
        title="Hay un lote sin terminar"
        description={
          isPaused
            ? 'Puede descartarlo, o volver a él y seguir en pausa hasta que presione Reanudar.'
            : 'Si lo continúa, la máquina se mueve de inmediato. Compruebe que no haya manos ni herramientas dentro.'
        }
        actions={[
          {
            label: 'Descartar lote',
            variant: 'outline',
            onSelect: () => void enterAutoMode('discard'),
          },
          { label: 'Continuar lote', onSelect: () => void enterAutoMode('continue') },
        ]}
      />
    </div>
  )
}
