import { Button } from '@renderer/components/ui/button'
import { cn } from '@renderer/lib/utils'
import { useAlarmStore } from '@renderer/store/alarmStore'
import { BellRing, Check, TriangleAlert } from 'lucide-react'
import React from 'react'

const formatTime = (time: number): string =>
  new Date(time).toLocaleString('es', { dateStyle: 'short', timeStyle: 'medium' })

export const AlarmPanel: React.FC = () => {
  const { alarms, acknowledge, acknowledgeAll } = useAlarmStore()
  const pending = alarms.filter((alarm) => !alarm.acknowledged)
  const history = alarms.filter((alarm) => alarm.acknowledged)

  if (alarms.length === 0) {
    return <p className="text-muted-foreground p-4 text-sm">No hubo alarmas.</p>
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {pending.length > 0 ? `Sin reconocer (${pending.length})` : 'Nada sin reconocer'}
        </h3>
        {pending.length > 1 && (
          <Button variant="outline" onClick={acknowledgeAll}>
            Reconocer todas
          </Button>
        )}
      </div>
      <ul className="space-y-2">
        {pending.map((alarm) => {
          const isHigh = alarm.severity === 'high'
          const Icon = isHigh ? TriangleAlert : BellRing
          return (
            <li
              key={alarm.id}
              className={cn(
                'rounded-md border-l-4 p-3',
                isHigh ? 'border-l-destructive bg-destructive/15' : 'border-l-warning bg-warning/15'
              )}
            >
              <p className="flex items-center gap-2 font-semibold">
                <Icon className="size-4 shrink-0" aria-hidden />
                {alarm.title}
              </p>
              <p className="mt-1 text-sm">{alarm.action}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-muted-foreground text-xs">
                  {isHigh ? 'Alta' : 'Media'} · {formatTime(alarm.time)}
                  {alarm.count > 1 && ` · ${alarm.count} veces`}
                </p>
                <Button variant="outline" onClick={() => acknowledge(alarm.id)}>
                  Reconocer
                </Button>
              </div>
            </li>
          )
        })}
      </ul>

      {history.length > 0 && (
        <>
          <h3 className="text-sm font-semibold">Historial</h3>
          <ul className="divide-y text-sm">
            {history.map((alarm) => (
              <li key={alarm.id} className="flex items-start gap-2 py-2">
                <Check className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
                <div>
                  <p>{alarm.title}</p>
                  <p className="text-muted-foreground text-xs">
                    {formatTime(alarm.time)}
                    {alarm.count > 1 && ` · ${alarm.count} veces`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
