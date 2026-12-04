import { useSettingsStore } from '@renderer/store/settingsStore'
import React, { useState } from 'react'
import { Button } from './ui/button'
import { Checkbox } from './ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog'
import { Input } from './ui/input'
import { Label } from './ui/label'

export const MAX_LOT_SIZE = 64

interface LotNumberDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (lotNumber: string, lotSize: number) => void
}

export const LotNumberDialog: React.FC<LotNumberDialogProps> = (props) => {
  const { open, onOpenChange, onConfirm } = props

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Iniciar lote</DialogTitle>
          <DialogDescription>La máquina empieza a moverse al confirmar.</DialogDescription>
        </DialogHeader>
        {/* Mounted on opening, so every batch starts with an empty form */}
        <LotForm
          onCancel={() => onOpenChange(false)}
          onConfirm={(lotNumber, lotSize) => {
            onOpenChange(false)
            onConfirm(lotNumber, lotSize)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

interface LotFormProps {
  onCancel: () => void
  onConfirm: (lotNumber: string, lotSize: number) => void
}

const LotForm: React.FC<LotFormProps> = ({ onCancel, onConfirm }) => {
  const defaultSize = useSettingsStore((s) => s.dosing.lotSize)
  const [lotNumber, setLotNumber] = useState('')
  const [lotSize, setLotSize] = useState(String(defaultSize))
  const [isReady, setIsReady] = useState(false)

  const size = Number(lotSize)
  const isSizeValid = Number.isInteger(size) && size >= 1 && size <= MAX_LOT_SIZE
  const canStart = lotNumber.trim() !== '' && isSizeValid && isReady

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (canStart) onConfirm(lotNumber.trim(), size)
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="lot-number">Número de lote</Label>
        <Input
          id="lot-number"
          className="h-11"
          autoFocus
          autoComplete="off"
          value={lotNumber}
          onChange={(event) => setLotNumber(event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="lot-size">Cantidad de pastillas</Label>
        <Input
          id="lot-size"
          className="h-11"
          type="number"
          min={1}
          max={MAX_LOT_SIZE}
          value={lotSize}
          aria-invalid={!isSizeValid}
          aria-describedby="lot-size-help"
          onChange={(event) => setLotSize(event.target.value)}
        />
        <p
          id="lot-size-help"
          className={isSizeValid ? 'text-muted-foreground text-sm' : 'text-sm font-semibold'}
        >
          De 1 a {MAX_LOT_SIZE}.
        </p>
      </div>

      {/* The machine has no sensor for any of this, so a person has to look */}
      <div className="bg-muted flex items-start gap-3 rounded-md p-3">
        <Checkbox
          id="lot-ready"
          className="mt-0.5 size-5"
          checked={isReady}
          onCheckedChange={(checked) => setIsReady(checked === true)}
        />
        <Label htmlFor="lot-ready" className="cursor-pointer leading-snug font-normal">
          Revisé la máquina: hay un frasco vacío en el elevador, pastillas en la rueda, y no hay
          manos ni herramientas dentro.
        </Label>
      </div>

      <DialogFooter className="gap-2 sm:space-x-0">
        <Button type="button" size="lg" variant="outline" onClick={onCancel}>
          Volver
        </Button>
        <Button type="submit" size="lg" disabled={!canStart}>
          Iniciar lote
        </Button>
      </DialogFooter>
    </form>
  )
}
