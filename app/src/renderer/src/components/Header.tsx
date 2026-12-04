import mark from '@renderer/assets/mark.svg'
import { useMachine } from '@renderer/hooks/useMachine'
import { cn } from '@renderer/lib/utils'
import { useAlarmStore } from '@renderer/store/alarmStore'
import { useConnectionStore } from '@renderer/store/connectionStore'
import { Panel, useUIStore } from '@renderer/store/uiStore'
import { Bell, Cable, LucideIcon, Settings2, Terminal, Unplug } from 'lucide-react'
import React from 'react'
import { ModeSelector } from './ModeSelector'

export const Header: React.FC = () => {
  const { snapshot } = useMachine()
  const selectedPort = useConnectionStore((s) => s.selectedPort)
  const pending = useAlarmStore((s) => s.alarms.filter((a) => !a.acknowledged).length)
  const LinkIcon = snapshot.linkLost ? Unplug : Cable

  return (
    <header className="bg-card flex h-14 shrink-0 items-center gap-3 border-b px-3">
      <img src={mark} alt="Lotech" className="size-8 max-md:hidden" />
      <ModeSelector />
      <p className="text-muted-foreground flex min-w-0 items-center gap-2 text-sm max-md:hidden">
        <LinkIcon className="size-4 shrink-0" aria-hidden />
        <span className="truncate">
          {snapshot.linkLost ? 'Sin comunicación' : `Conectado a ${selectedPort}`}
        </span>
      </p>
      <nav aria-label="Paneles" className="ml-auto flex gap-1">
        <PanelButton panel="alarms" label="Alarmas" Icon={Bell} badge={pending} />
        <PanelButton panel="settings" label="Configuración" Icon={Settings2} />
        <PanelButton panel="log" label="Registro" Icon={Terminal} />
      </nav>
    </header>
  )
}

interface PanelButtonProps {
  panel: Panel
  label: string
  Icon: LucideIcon
  badge?: number
}

const PanelButton: React.FC<PanelButtonProps> = (props) => {
  const { panel, label, Icon, badge = 0 } = props
  const isOpen = useUIStore((s) => s.openPanel === panel)
  const togglePanel = useUIStore((s) => s.togglePanel)

  return (
    <button
      onClick={() => togglePanel(panel)}
      aria-expanded={isOpen}
      aria-label={badge > 0 ? `${label}, ${badge} sin reconocer` : label}
      className={cn(
        'focus-visible:ring-foreground hover:bg-muted flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-md px-3 text-sm focus-visible:ring-2 focus-visible:outline-none',
        isOpen && 'bg-muted font-medium'
      )}
    >
      <Icon className="size-5" aria-hidden />
      <span className="max-lg:hidden">{label}</span>
      {badge > 0 && (
        <span className="bg-warning text-warning-foreground min-w-5 rounded-full px-1.5 text-xs leading-5 font-bold">
          {badge}
        </span>
      )}
    </button>
  )
}
