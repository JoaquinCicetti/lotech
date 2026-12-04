import { PROCESS_STATES } from '@renderer/constants/states'
import { AppMode, MachineState } from '@renderer/types'
import { AlarmDefinition } from './alarms'

/** The controller sends a heartbeat every 5 s, so silence for longer means trouble. */
export const LINK_TIMEOUT_MS = 7000

export type StopRequest = 'none' | 'pending' | 'unconfirmed'

export interface MachineSnapshot {
  linkLost: boolean
  isSynced: boolean
  mode: AppMode
  machineState: MachineState
  isPaused: boolean
  startPending: boolean
  hasFault: boolean
  isEmergencyStopped: boolean
  emergencyButtonHeld: boolean
  stopRequest: StopRequest
  physicalRestrictions: boolean
  pillCount: number
  lotSize: number
  /** Most recent high alarm, to explain a fault */
  lastFault: AlarmDefinition | null
}

/** critical: danger. warning: not normal. action: waiting for the operator. */
export type StatusTone = 'critical' | 'warning' | 'action' | 'running' | 'idle'

export interface MachineStatus {
  kind:
    | 'linkLost'
    | 'syncing'
    | 'stopUnconfirmed'
    | 'stopping'
    | 'stopped'
    | 'fault'
    | 'bypassed'
    | 'manual'
    | 'paused'
    | 'complete'
    | 'starting'
    | 'running'
    | 'ready'
  tone: StatusTone
  title: string
  detail: string
}

/** Between leaving the start stage and waiting for the jar to be removed. */
export function isMidBatch(state: MachineState): boolean {
  return state !== MachineState.INICIO && state !== MachineState.RETIRO
}

/** The single answer to "what is the machine doing, and what should I do?" */
export function getMachineStatus(m: MachineSnapshot): MachineStatus {
  if (m.linkLost) {
    return {
      kind: 'linkLost',
      tone: 'critical',
      title: 'Sin comunicación con la máquina',
      detail:
        'Puede seguir en movimiento y los datos en pantalla son viejos. Para detenerla, use el botón de emergencia de la máquina.',
    }
  }
  if (m.stopRequest === 'unconfirmed') {
    return {
      kind: 'stopUnconfirmed',
      tone: 'critical',
      title: 'Parada sin confirmar',
      detail: 'La máquina no respondió. Use el botón de emergencia de la máquina.',
    }
  }
  if (m.stopRequest === 'pending') {
    return {
      kind: 'stopping',
      tone: 'critical',
      title: 'Deteniendo…',
      detail: 'Esperando a la máquina.',
    }
  }
  if (m.isEmergencyStopped) {
    return {
      kind: 'stopped',
      tone: 'critical',
      title: 'Máquina detenida',
      detail: m.emergencyButtonHeld
        ? 'El botón de emergencia está presionado. Resuelva la causa y suéltelo para poder restablecer.'
        : 'Compruebe que no haya peligro y presione Restablecer. La máquina no se moverá.',
    }
  }
  if (!m.isSynced) {
    return {
      kind: 'syncing',
      tone: 'idle',
      title: 'Consultando a la máquina…',
      detail: 'Los controles se habilitan cuando responda.',
    }
  }
  if (m.hasFault) {
    return {
      kind: 'fault',
      tone: 'critical',
      title: m.lastFault?.title ?? 'Lote detenido por un error',
      detail: m.lastFault?.action ?? 'Revise la máquina. Luego presione Restablecer.',
    }
  }
  if (m.mode === AppMode.MANUAL) {
    return m.physicalRestrictions
      ? {
          kind: 'manual',
          tone: 'idle',
          title: 'Modo manual',
          detail: 'Cada parte se mueve por separado. Para procesar un lote, pase a Auto.',
        }
      : {
          kind: 'bypassed',
          tone: 'warning',
          title: 'Modo manual, protecciones desactivadas',
          detail: 'Los motores no se detienen en los topes y el molinillo puede arrancar abierto.',
        }
  }
  if (m.isPaused) {
    return {
      kind: 'paused',
      tone: 'warning',
      title: 'Lote en pausa',
      detail: 'Al reanudar, la máquina se mueve de inmediato y repite la etapa actual.',
    }
  }
  if (m.machineState === MachineState.RETIRO) {
    return {
      kind: 'complete',
      tone: 'action',
      title: 'Lote terminado',
      detail: 'Retire el frasco y presione Restablecer para preparar el próximo lote.',
    }
  }
  if (isMidBatch(m.machineState)) {
    const stage = PROCESS_STATES.find((state) => state.id === m.machineState)?.name ?? ''
    const perPill = [MachineState.DOSIFICACION, MachineState.PESAJE, MachineState.TRASPASO]
    return {
      kind: 'running',
      tone: 'running',
      title: `En marcha: ${stage.toLowerCase()}`,
      detail: perPill.includes(m.machineState)
        ? `Pastilla ${Math.min(m.pillCount + 1, m.lotSize)} de ${m.lotSize}. Mantenga las manos fuera de la máquina.`
        : 'Mantenga las manos fuera de la máquina.',
    }
  }
  if (m.startPending) {
    return {
      kind: 'starting',
      tone: 'running',
      title: 'Iniciando…',
      detail: 'Esperando a la máquina.',
    }
  }
  return {
    kind: 'ready',
    tone: 'idle',
    title: 'Lista para un lote',
    detail: 'Cargue las pastillas, ponga un frasco vacío y presione Iniciar lote.',
  }
}

/** Which controls make sense now. Stopping is always allowed. */
export function getPermissions(m: MachineSnapshot): {
  start: boolean
  pause: boolean
  resume: boolean
  cancel: boolean
  reset: boolean
  changeMode: boolean
  manualControls: boolean
  settings: boolean
} {
  const { kind } = getMachineStatus(m)
  const is = (...kinds: MachineStatus['kind'][]): boolean => kinds.includes(kind)
  const midBatch = m.mode === AppMode.AUTO && isMidBatch(m.machineState) && !m.hasFault
  return {
    start: is('ready'),
    pause: is('running'),
    resume: is('paused'),
    cancel: is('running', 'paused'),
    reset: is('fault', 'complete') || (is('stopped') && !m.emergencyButtonHeld),
    changeMode: is('ready', 'running', 'paused', 'complete', 'manual', 'bypassed', 'fault'),
    // A fault may need the parts moved by hand to clear it
    manualControls: is('manual', 'bypassed') || (is('fault') && m.mode === AppMode.MANUAL),
    settings: !midBatch && !is('linkLost', 'syncing', 'stopping', 'stopUnconfirmed', 'starting'),
  }
}
