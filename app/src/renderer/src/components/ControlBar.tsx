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
import { Fold } from './Fold'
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
    <footer className="bg-card shrink-0 border-t p-3">
      <Fold open={isAuto}>
        <div className="pb-3">
          <ProcessStepper />
        </div>
      </Fold>

      {/* The right side is reserved for the stop button, which floats above everything */}
      <div className="flex min-h-16 flex-wrap items-center md:pr-56 max-md:[&_svg]:hidden">
        <Fold open={isAuto} sidewaysFrom="md" className="max-md:w-full">
          <div className="flex gap-2 max-md:pb-2 md:pr-2 max-md:[&>*]:flex-1">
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
        </Fold>
        <div className="flex min-h-16 items-center max-md:mr-36">
          <Fold open={isAuto} sidewaysFrom="md">
            <div className="pr-2">
              <Button
                size="lg"
                variant="outline"
                className="max-md:px-2.5"
                disabled={!can.cancel}
                onClick={() => setIsCancelling(true)}
              >
                <X /> Cancelar lote
              </Button>
            </div>
          </Fold>
          <Button
            size="lg"
            variant={can.reset ? 'default' : 'outline'}
            className="max-md:px-2.5"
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
