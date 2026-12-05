/**
 * Turns the controller's messages into alarms an operator can act on: what happened,
 * and what to do about it. Messages that need no response are not alarms.
 */
export type AlarmSeverity = 'high' | 'medium'

export interface AlarmDefinition {
  code: string
  severity: AlarmSeverity
  title: string
  action: string
}

const define = (
  code: string,
  severity: AlarmSeverity,
  title: string,
  action: string
): AlarmDefinition => ({ code, severity, title, action })

export const APP_ALARMS = {
  stopUnconfirmed: define(
    'STOP_UNCONFIRMED',
    'high',
    'La máquina no confirmó la parada',
    'Use el botón de emergencia de la máquina. No se acerque hasta que todo esté quieto.'
  ),
  startUnconfirmed: define(
    'START_UNCONFIRMED',
    'medium',
    'La máquina no arrancó',
    'El lote se canceló. Inicie de nuevo. Si se repite, apague y encienda el controlador.'
  ),
  linkLost: define(
    'LINK_LOST',
    'high',
    'Se perdió la comunicación con la máquina',
    'Revise el cable USB y la alimentación. La máquina puede haber seguido funcionando.'
  ),
  controllerRestarted: define(
    'CONTROLLER_RESTARTED',
    'high',
    'El controlador se reinició durante un lote',
    'El lote se perdió. Revise la alimentación y retire el frasco antes de empezar otro.'
  ),
  emergencyButton: define(
    'EMERGENCY_BUTTON',
    'high',
    'Se presionó el botón de emergencia',
    'Resuelva la causa, suelte el botón y presione Restablecer.'
  ),
}

const GRINDER_BLOCKED = define(
  'GRINDER_BLOCKED',
  'medium',
  'El molinillo no arrancó',
  'Solo funciona con el elevador arriba. Suba el elevador.'
)

const ALARMS: [RegExp, AlarmDefinition][] = [
  [
    /ELEVADOR NO SUBIO|ELEVATOR_TIMEOUT_NOT_AT_TOP/,
    define(
      'ELEVATOR_NOT_UP',
      'high',
      'El elevador no llegó arriba',
      'Revise si hay algo trabado y que el frasco esté bien puesto. Luego presione Restablecer.'
    ),
  ],
  [
    /ELEVADOR NO BAJO|ELEVATOR_DOWN_TIMEOUT_NOT_AT_BOTTOM/,
    define(
      'ELEVATOR_NOT_DOWN',
      'high',
      'El elevador no llegó abajo',
      'Revise si hay algo trabado debajo del elevador. Luego presione Restablecer.'
    ),
  ],
  [
    /SYSTEM_IN_ERROR_STATE/,
    define(
      'CONTROLLER_ERROR',
      'high',
      'El controlador detuvo el lote por un error',
      'Revise la máquina. Luego presione Restablecer.'
    ),
  ],
  [
    /^PROX:(INIT_)?FAIL/,
    define(
      'ELEVATOR_SENSOR',
      'high',
      'El sensor del elevador no responde',
      'No inicie un lote. Revise el cable del sensor y reinicie el controlador.'
    ),
  ],
  [
    /^ELEVATOR:TIMEOUT_/,
    define(
      'ELEVATOR_TIMEOUT',
      'medium',
      'El elevador se detuvo por tiempo máximo',
      'Revise si hay algo trabado antes de moverlo de nuevo.'
    ),
  ],
  // The last two come from older firmware
  [/^GRINDER:BLOCKED|GRINDER_BLOCKED|GRINDER_REQUIRES/, GRINDER_BLOCKED],
  [
    /ELEVADOR NO ARRIBA|ELEVATOR_MUST_BE_UP/,
    define(
      'ELEVATOR_DROPPED',
      'high',
      'El elevador no estaba arriba',
      'El lote se detuvo. Revise el elevador y su sensor. Luego presione Restablecer.'
    ),
  ],
  [
    /GRINDER_STOPPED_NOT_AT_TOP/,
    define(
      'GRINDER_STOPPED',
      'medium',
      'El molinillo se apagó',
      'El elevador dejó de estar arriba. Súbalo antes de encenderlo de nuevo.'
    ),
  ],
  [
    /^(?!DEBUG).*:TIMEOUT_PROTECTION/,
    define(
      'ACTUATOR_TIMEOUT',
      'medium',
      'Un actuador se apagó por tiempo máximo',
      'Déjelo enfriar. Si se repite, revise los tiempos máximos en Configuración.'
    ),
  ],
  [
    /^WARNING:WEIGHT_TIMEOUT/,
    define(
      'WEIGHT_TIMEOUT',
      'medium',
      'No se pudo pesar una pastilla',
      'El lote continúa, pero ese peso no es confiable. Revise la balanza.'
    ),
  ],
  [
    // Not LOADCELL:NOT_READY, which repeats every 5 s and could never be acknowledged
    /^WARNING:NO_LOADCELL|^LOADCELL:(TARE_TIMEOUT|TARE_NOT_READY|INIT_FAIL)/,
    define(
      'LOAD_CELL',
      'medium',
      'La balanza no responde',
      'Los pesos no son confiables. Revise el cable de la celda de carga.'
    ),
  ],
]

/** Commands the controller refused. Feedback for whoever sent them, not an alarm. */
const REJECTIONS: [RegExp, string][] = [
  [/_REQUIRES_AUTO/, 'Ese comando solo funciona en modo Auto'],
  [/_REQUIRES_MANUAL|MANUAL_MODE_REQUIRED|MANUAL_CMD_IN_AUTO/, 'Ese comando es para modo Manual'],
  [/CANNOT_DISABLE_RESTRICTIONS/, 'Las protecciones no se pueden desactivar en modo Auto'],
  [/EMERGENCY_ACTIVE/, 'La emergencia sigue activa. Presione Restablecer.'],
  [/RESET_BLOCKED_BUTTON_PRESSED/, 'Suelte el botón de emergencia antes de restablecer'],
  [/TARE_BLOCKED_PARTS_ON/, 'Apague el molinillo y los empujadores antes de poner en cero'],
  [/GRINDER_RUNNING_CANNOT_LOWER/, 'Apague el molinillo antes de bajar el elevador'],
  [/DOSING_SETTINGS_OUT_OF_RANGE/, 'Ranuras o pastillas por lote fuera de rango'],
  [/ELEVATOR_SPEED_OUT_OF_RANGE/, 'Velocidad del elevador fuera de rango'],
  [/UNKNOWN_CMD/, 'El controlador no reconoce ese comando'],
]

// Shown as a state of the machine, or not worth anyone's attention.
const IGNORED = /SAFETY_BYPASSED|CLEARED_BY_USER|Emergency button is PRESSED/

export function getAlarm(line: string): AlarmDefinition | null {
  const known = ALARMS.find(([pattern]) => pattern.test(line))
  if (known) return known[1]
  if (IGNORED.test(line) || getRejection(line)) return null

  const other = /^(ERROR|WARNING):\s*(.+)$/.exec(line)
  if (!other) return null
  return define(
    other[2],
    other[1] === 'ERROR' ? 'high' : 'medium',
    `Mensaje del controlador: ${other[2]}`,
    'Revise la máquina. El registro técnico tiene más detalle.'
  )
}

export function getRejection(line: string): string | null {
  if (!/^(ERROR|WARNING):/.test(line)) return null
  return REJECTIONS.find(([pattern]) => pattern.test(line))?.[1] ?? null
}
