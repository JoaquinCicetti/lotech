import { stopEverything } from '@renderer/machine/actions'
import { OctagonX } from 'lucide-react'
import React from 'react'
import { createPortal } from 'react-dom'

/**
 * Always in the same corner and above every dialog, and never disabled: pressing it
 * twice is harmless. It depends on the computer and the cable, so it is deliberately
 * not called an emergency stop. That is the button on the machine.
 */
export const StopButton: React.FC = () =>
  createPortal(
    <button
      onClick={() => void stopEverything()}
      title="Detiene todos los motores. En una emergencia use el botón de la máquina."
      className="bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-foreground pointer-events-auto fixed right-3 bottom-3 z-[150] flex h-16 w-36 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-white text-lg leading-tight font-bold shadow-lg focus-visible:ring-4 focus-visible:outline-none active:scale-95 md:w-52"
    >
      <OctagonX className="size-8 shrink-0" aria-hidden />
      PARAR TODO
    </button>,
    document.body
  )
