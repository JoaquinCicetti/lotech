import { Input } from '@renderer/components/ui/input'
import { Label } from '@renderer/components/ui/label'
import { Slider } from '@renderer/components/ui/slider'
import React, { useEffect, useId, useState } from 'react'

export interface SettingFieldProps {
  label: string
  help: string
  unit?: string
  value: number
  min: number
  max: number
  step: number
  disabled: boolean
  /** Called once per change, when the slider is released or the number is entered */
  onCommit: (value: number) => void
}

export const SettingField: React.FC<SettingFieldProps> = (props) => {
  const { label, help, unit, value, min, max, step, disabled, onCommit } = props
  const id = useId()
  const [draft, setDraft] = useState(String(value))

  // Follow the value the controller reports
  useEffect(() => setDraft(String(value)), [value])

  const commit = (text: string): void => {
    const number = Number(text)
    if (text.trim() === '' || !Number.isFinite(number)) return setDraft(String(value))
    const next = Math.min(max, Math.max(min, number))
    setDraft(String(next))
    if (next !== value) onCommit(next)
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        <div className="flex items-center gap-1.5">
          <Input
            id={id}
            type="number"
            min={min}
            max={max}
            step="any"
            value={draft}
            disabled={disabled}
            aria-describedby={`${id}-help`}
            className="h-9 w-24 text-right tabular-nums"
            onChange={(event) => setDraft(event.target.value)}
            onBlur={(event) => commit(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && commit(event.currentTarget.value)}
          />
          <span className="text-muted-foreground w-14 text-sm">{unit}</span>
        </div>
      </div>
      <Slider
        aria-label={label}
        value={[Number(draft) || min]}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={([next]) => setDraft(String(next))}
        onValueCommit={([next]) => commit(String(next))}
      />
      <p id={`${id}-help`} className="text-muted-foreground text-xs">
        {help} De {min} a {max}.
      </p>
    </div>
  )
}
