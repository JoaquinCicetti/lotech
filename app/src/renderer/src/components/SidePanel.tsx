import { X } from 'lucide-react'
import React from 'react'
import { Button } from './ui/button'

interface SidePanelProps {
  title: string
  onClose: () => void
  children: React.ReactNode
}

/** Opens over the 3D view only, so the status, readings and controls stay in sight. */
export const SidePanel: React.FC<SidePanelProps> = (props) => {
  const { title, onClose, children } = props

  return (
    <section
      aria-label={title}
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      className="bg-card absolute inset-y-0 right-0 z-30 flex w-[440px] max-w-full flex-col border-l shadow-2xl"
    >
      <div className="flex items-center justify-between border-b py-1 pr-1 pl-4">
        <h2 className="font-semibold">{title}</h2>
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Cerrar"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </section>
  )
}
