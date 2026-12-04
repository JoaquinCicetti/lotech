import { useMachine } from '@renderer/hooks/useMachine'
import {
  cancelBatch,
  pauseBatch,
  resetMachine,
  resumeBatch,
  startBatch,
} from '@renderer/machine/actions'
import { AppMode } from '@renderer/types'
import { Pause, Play, RotateCcw, X } from 'lucide-react'
import React, { useState } from 'react'
import { ConfirmDialog } from './ConfirmDialog'
import { LotNumberDialog } from './LotNumberDialog'
import { ProcessStepper } from './ProcessStepper'
import { StopButton } from './StopButton'
import { Button } from './ui/button'

/**
 * Each action keeps its own place and is disabled when it does not apply, so a double
 * click on Pause can never land on Resume.
 */
export const ControlBar: React.FC = () => {
  const { snapshot, can } = useMachine()
  const [isStarting, setIsStarting] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const isAuto = snapshot.mode === AppMode.AUTO

  return (
    <footer className="bg-card shrink-0 space-y-3 border-t p-3">
      {isAuto && <ProcessStepper />}

      {/* The right side is reserved for the stop button, which floats above everything */}
      <div className="flex min-h-16 flex-wrap items-center gap-2 md:pr-56 max-md:[&_svg]:hidden">
        {isAuto && (
          <div className="flex gap-2 max-md:w-full max-md:[&>*]:flex-1">
            <Button size="lg" disabled={!can.start} onClick={() => setIsStarting(true)}>
              <Play /> Iniciar lote
            </Button>
            <Button size="lg" variant="outline" disabled={!can.pause} onClick={pauseBatch}>
              <Pause /> Pausar
            </Button>
            <Button size="lg" variant="outline" disabled={!can.resume} onClick={resumeBatch}>
              <Play /> Reanudar
            </Button>
          </div>
        )}
        <div className="flex min-h-16 items-center gap-2 max-md:mr-36 max-md:[&>*]:px-2.5">
          {isAuto && (
            <Button
              size="lg"
              variant="outline"
              disabled={!can.cancel}
              onClick={() => setIsCancelling(true)}
            >
              <X /> Cancelar lote
            </Button>
          )}
          <Button
            size="lg"
            variant={can.reset ? 'default' : 'outline'}
            disabled={!can.reset}
            onClick={resetMachine}
          >
            <RotateCcw /> Restablecer
          </Button>
        </div>
      </div>

      <StopButton />
      <LotNumberDialog
        open={isStarting && can.start}
        onOpenChange={setIsStarting}
        onConfirm={(lotNumber, lotSize) => void startBatch(lotNumber, lotSize)}
      />
      <ConfirmDialog
        open={isCancelling && can.cancel}
        onClose={() => setIsCancelling(false)}
        title="¿Cancelar el lote?"
        description="La máquina se detiene y el lote no se puede continuar. Las pastillas que ya están en el frasco quedan ahí. Se guarda el reporte con lo pesado hasta ahora."
        actions={[{ label: 'Cancelar el lote', onSelect: () => void cancelBatch() }]}
      />
    </footer>
  )
}
