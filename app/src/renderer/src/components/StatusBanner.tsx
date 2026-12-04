import { Button } from '@renderer/components/ui/button'
import { useMachine } from '@renderer/hooks/useMachine'
import { cn } from '@renderer/lib/utils'
import { MachineStatus, StatusTone } from '@renderer/machine/status'
import { useAlarmStore } from '@renderer/store/alarmStore'
import { useUIStore } from '@renderer/store/uiStore'
import {
  BellRing,
  CircleCheck,
  CircleDot,
  Hand,
  LucideIcon,
  OctagonX,
  PackageCheck,
  Pause,
  Play,
  ShieldOff,
  TriangleAlert,
  Unplug,
} from 'lucide-react'
import React from 'react'

// Colour is never the only cue: every state also has its own icon and words.
const TONES: Record<StatusTone, string> = {
  critical: 'bg-destructive text-destructive-foreground',
  warning: 'bg-warning text-warning-foreground',
  action: 'bg-primary text-primary-foreground',
  running: 'bg-card text-foreground border-l-8 border-l-ok',
  idle: 'bg-card text-foreground border-l-8 border-l-muted-foreground/50',
}

const ICONS: Record<MachineStatus['kind'], LucideIcon> = {
  linkLost: Unplug,
  syncing: CircleDot,
  stopUnconfirmed: TriangleAlert,
  stopping: OctagonX,
  stopped: OctagonX,
  fault: TriangleAlert,
  bypassed: ShieldOff,
  manual: Hand,
  paused: Pause,
  complete: PackageCheck,
  starting: Play,
  running: Play,
  ready: CircleCheck,
}

interface StatusBannerProps {
  onReconnect: () => void
}

/** Always visible: what the machine is doing and what to do next. */
export const StatusBanner: React.FC<StatusBannerProps> = (props) => {
  const { onReconnect } = props
  const { status } = useMachine()
  const Icon = ICONS[status.kind]
  const isCritical = status.tone === 'critical'

  return (
    <div className="bg-card">
      <div
        role={isCritical ? 'alert' : 'status'}
        data-status={status.kind}
        className={cn(
          'flex min-h-16 items-center gap-3 border-b px-4 py-2 transition-colors duration-300',
          TONES[status.tone]
        )}
      >
        <Icon className="size-7 shrink-0" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-tight font-semibold md:text-xl">{status.title}</p>
          <p className="text-sm leading-snug">{status.detail}</p>
        </div>
        {status.kind === 'linkLost' && (
          <Button variant="secondary" size="lg" onClick={onReconnect}>
            Reconectar
          </Button>
        )}
      </div>
      {!isCritical && <AlarmStrip />}
    </div>
  )
}

/** The newest alarm nobody has acknowledged. It stays until somebody does. */
const AlarmStrip: React.FC = () => {
  const alarms = useAlarmStore((s) => s.alarms)
  const acknowledge = useAlarmStore((s) => s.acknowledge)
  const togglePanel = useUIStore((s) => s.togglePanel)
  const isPanelOpen = useUIStore((s) => s.openPanel === 'alarms')

  const pending = alarms.filter((alarm) => !alarm.acknowledged)
  const alarm = pending[0]
  if (!alarm || isPanelOpen) return null

  return (
    <div
      role="alert"
      className="border-warning bg-warning/15 flex flex-wrap items-center gap-x-3 gap-y-1 border-b-2 px-4 py-2 text-sm"
    >
      <BellRing className="size-5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 basis-60">
        <strong>{alarm.title}.</strong> {alarm.action}
      </p>
      {pending.length > 1 && (
        <Button variant="ghost" onClick={() => togglePanel('alarms')}>
          Ver {pending.length - 1} más
        </Button>
      )}
      <Button variant="outline" onClick={() => acknowledge(alarm.id)}>
        Reconocer
      </Button>
    </div>
  )
}
