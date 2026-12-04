import { AlarmDefinition } from '@renderer/machine/alarms'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Alarm extends AlarmDefinition {
  id: number
  time: number
  /** Times it was raised before being acknowledged */
  count: number
  acknowledged: boolean
}

interface AlarmStore {
  /** Newest first */
  alarms: Alarm[]
  raise: (definition: AlarmDefinition) => void
  acknowledge: (id: number) => void
  acknowledgeAll: () => void
}

const HISTORY_LENGTH = 100

export const useAlarmStore = create<AlarmStore>()(
  persist(
    (set) => ({
      alarms: [],

      raise: (definition) =>
        set(({ alarms }) => {
          // A repeat of something nobody has dealt with yet is the same alarm.
          const open = alarms.find((a) => a.code === definition.code && !a.acknowledged)
          const now = Date.now()
          // The controller often reports one problem in two messages
          const isEcho = open !== undefined && now - open.time < 1000
          const alarm: Alarm = {
            ...definition,
            id: open?.id ?? alarms.reduce((max, a) => Math.max(max, a.id), 0) + 1,
            time: now,
            count: (open?.count ?? 0) + (isEcho ? 0 : 1),
            acknowledged: false,
          }
          return { alarms: [alarm, ...alarms.filter((a) => a !== open)].slice(0, HISTORY_LENGTH) }
        }),

      acknowledge: (id) =>
        set(({ alarms }) => ({
          alarms: alarms.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)),
        })),

      acknowledgeAll: () =>
        set(({ alarms }) => ({ alarms: alarms.map((a) => ({ ...a, acknowledged: true })) })),
    }),
    { name: 'lotech-alarms' }
  )
)
