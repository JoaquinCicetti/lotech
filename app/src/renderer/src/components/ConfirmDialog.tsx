import React from 'react'
import { Button } from './ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog'

export interface ConfirmAction {
  label: string
  onSelect: () => void
  variant?: 'default' | 'outline'
}

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  title: string
  /** What will physically happen */
  description: string
  actions: ConfirmAction[]
}

/** Focus starts on going back, so a stray Enter never confirms. */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = (props) => {
  const { open, onClose, title, description, actions } = props
  const backRef = React.useRef<HTMLButtonElement>(null)

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          backRef.current?.focus()
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-foreground text-base">{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:space-x-0">
          <Button ref={backRef} size="lg" variant="outline" onClick={onClose}>
            Volver
          </Button>
          {actions.map((action) => (
            <Button
              key={action.label}
              size="lg"
              variant={action.variant}
              onClick={() => {
                onClose()
                action.onSelect()
              }}
            >
              {action.label}
            </Button>
          ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
