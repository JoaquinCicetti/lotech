import { useMachine } from '@renderer/hooks/useMachine'
import { cn } from '@renderer/lib/utils'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import React, { useEffect, useState } from 'react'
import { PROCESS_STATES } from '../constants/states'

/** Where the batch is, and how far along the current stage should be. */
export const ProcessStepper: React.FC = () => {
  const { snapshot, status } = useMachine()
  const stateProgress = useControllerStateStore((s) => s.stateProgress)
  const [percent, setPercent] = useState(0)
  const isMoving = status.kind === 'running'

  useEffect(() => {
    if (!stateProgress || !isMoving) return
    const update = (): void => {
      const elapsed = Date.now() - stateProgress.startTime
      setPercent(Math.min((elapsed / stateProgress.expectedDuration) * 100, 100))
    }
    update()
    const interval = setInterval(update, 100)
    return () => clearInterval(interval)
  }, [stateProgress, isMoving])

  const currentIndex = PROCESS_STATES.findIndex((state) => state.id === snapshot.machineState)
  const hasProgress = isMoving && stateProgress?.state === snapshot.machineState

  return (
    <ol aria-label="Etapas del lote" className="grid grid-cols-9 gap-1">
      {PROCESS_STATES.map((state, index) => {
        const isActive = index === currentIndex
        const fill = index < currentIndex ? 100 : isActive ? (hasProgress ? percent : 100) : 0
        return (
          <li
            key={state.id}
            aria-current={isActive ? 'step' : undefined}
            className={cn('min-w-0', isActive ? 'font-semibold' : 'text-muted-foreground')}
          >
            <div className="bg-muted h-1.5 overflow-hidden rounded-full">
              <div
                className={cn('h-full', isActive ? 'bg-foreground' : 'bg-muted-foreground/60')}
                style={{ width: `${fill}%` }}
              />
            </div>
            <span className="mt-1 flex items-center justify-center gap-1.5 text-sm [&_svg]:size-4 [&_svg]:shrink-0">
              {state.icon}
              <span className="truncate max-lg:sr-only">{state.name}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
