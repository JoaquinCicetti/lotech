/**
 * The machine cycle, as the firmware runs it. Shared by the cycle explorer, the pill path
 * and the timing chart.
 *
 * Every fact here comes from `controller/src/state_machine.cpp`, `hardware.cpp`,
 * `commands.cpp`, `main.cpp`, `manual_mode.cpp` and `config.h`. When the firmware changes,
 * change this file. Anything the firmware does not decide (how long the elevator takes to
 * travel, how soon a reading settles) is marked as an estimate.
 */

export type Lang = 'es' | 'en'
export interface Text {
  es: string
  en: string
}

export const pick = (text: Text, lang: Lang): string => text[lang]

/** Seconds, in the page's language: "1,5 s" or "1.5 s" */
export const seconds = (ms: number, lang: Lang, digits = 1): string =>
  `${(ms / 1000).toLocaleString(lang === 'es' ? 'es-AR' : 'en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })} s`

/** The firmware's names, exactly as it prints them after `STATE:` */
export type StageId =
  | 'INICIO'
  | 'ASCENSOR'
  | 'DOSIF'
  | 'PESAJE'
  | 'TRASPASO'
  | 'MOLIENDA'
  | 'DESCARGA'
  | 'CIERRE'
  | 'RETIRO'
  | 'ERROR'

/** Pause, emergency and reset are not states of the firmware, but paths around them */
export type SideId = 'PAUSE' | 'EMERGENCY' | 'RESET'
export type NodeId = StageId | SideId

export type PartId = 'elevator' | 'wheel' | 'scale' | 'transfer' | 'grinder' | 'cap'

export const PARTS: { id: PartId; name: Text }[] = [
  { id: 'elevator', name: { es: 'Elevador', en: 'Elevator' } },
  { id: 'wheel', name: { es: 'Rueda', en: 'Wheel' } },
  { id: 'scale', name: { es: 'Balanza', en: 'Scale' } },
  { id: 'transfer', name: { es: 'Solenoide de traspaso', en: 'Transfer solenoid' } },
  { id: 'grinder', name: { es: 'Molino', en: 'Grinder' } },
  { id: 'cap', name: { es: 'Solenoide de tapa', en: 'Cap solenoid' } }
]

/** `on`: powered or moving. `idle`: stopped, with its position worth knowing. `off`: stopped. */
export interface PartState {
  level: 'on' | 'idle' | 'off'
  note: Text
}

const off: PartState = { level: 'off', note: { es: 'Apagado', en: 'Off' } }
const elevatorAt = (where: 'top' | 'bottom' | 'unknown'): PartState => ({
  level: 'idle',
  note: {
    top: { es: 'Quieto, arriba', en: 'Stopped, at the top' },
    bottom: { es: 'Quieto, abajo', en: 'Stopped, at the bottom' },
    unknown: { es: 'Quieto, donde haya quedado', en: 'Stopped, wherever it was' }
  }[where]
})

export interface Problem {
  /** What goes wrong */
  what: Text
  /** What the firmware does about it */
  response: Text
}

/** A timing setting, by the key the app sends in `SET_DELAYS` and its default */
export interface Timing {
  key: string
  ms: number
  role: Text
}

export interface Node {
  id: NodeId
  /** The firmware's name, or a plain label for the side paths */
  code: string
  name: Text
  summary: Text
  moves: Text
  endsWhen: Text
  /** `fixed`: a timer ends it. `sensor`: a sensor or the user ends it. */
  ending: 'fixed' | 'sensor' | 'user' | 'none'
  timings: Timing[]
  parts: Record<PartId, PartState>
  problems: Problem[]
  messages: string[]
  side?: boolean
}

// ------------------------------------------------------------------ defaults (config.h)

/** The firmware's default timings, in milliseconds (`T_*_DEFAULT` in `config.h`) */
export const DEFAULTS = {
  settle: 1500, // T_STEP_SETTLE_DEFAULT
  weight: 2000, // T_WEIGHT_SETTLE_DEFAULT
  transfer: 1200, // T_TRANSFER_DEFAULT
  grind: 5000, // T_GRIND_DEFAULT
  cap: 2500, // T_CAP_PUSH_DEFAULT
  elevUp: 4000, // T_ELEV_UP_DEFAULT
  elevDown: 4000, // T_ELEV_DOWN_DEFAULT
  transferMax: 10000, // T_TRANSFER_MAX_DEFAULT
  capMax: 10000, // T_CAP_MAX_DEFAULT
  grinderMax: 30000, // T_GRINDER_MAX_DEFAULT
  lotSize: 10, // LOT_SIZE_DEFAULT
  wheelDivisions: 42 // WHEEL_DIVISIONS_DEFAULT, twice the 21 slots
} as const

/** Steps the wheel turns per pill: `(STEPS_PER_REVOLUTION * 2) / wheel_divisions` */
export const DOSE_STEPS = Math.trunc((1600 * 2) / DEFAULTS.wheelDivisions) // 76

/**
 * How long one dose turn takes, worked out from the motor's profile: `motor.move()` with an
 * acceleration of 800 steps/s² (DOSING_ACCELERATION). 76 steps never reach the top speed, so
 * the wheel speeds up for half of them and slows down for the other half. The firmware does
 * not time this; it waits for the motor to finish.
 */
export const DOSE_TURN_MS = Math.round(2 * Math.sqrt(DOSE_STEPS / 800) * 1000) // about 616

/** Estimates: the firmware waits for a sensor here, so these depend on the machine */
export const ESTIMATES = {
  /** The app's simulator crosses the default 200 mm of travel at 800 steps/s in about 2.5 s */
  elevatorTravel: 2500,
  /** At least 3 readings at 10 per second, then 300 ms without change (`isWeightStable`) */
  weighing: 600,
  /** `scale.tare()` averages 10 readings at 10 per second and blocks the loop meanwhile */
  tare: 1000,
  /** A fixed `delay(100)` before the tare, after every pill but the last */
  tarePause: 100
} as const

// ------------------------------------------------------------------ the stages

const allOff = (elevator: PartState): Record<PartId, PartState> => ({
  elevator,
  wheel: off,
  scale: off,
  transfer: off,
  grinder: off,
  cap: off
})

export const NODES: Node[] = [
  {
    id: 'INICIO',
    code: 'INICIO',
    name: { es: 'Inicio', en: 'Start' },
    summary: {
      es: 'La máquina espera con todo apagado. Al entrar detiene cada parte.',
      en: 'The machine waits with everything off. On entry it stops every part.'
    },
    moves: { es: 'Nada.', en: 'Nothing.' },
    endsWhen: {
      es: 'La app envía START en modo Auto. El firmware también pide "frasco vacío" y "pastillas cargadas", pero hoy son marcas internas que valen sí: no lee ningún sensor.',
      en: 'The app sends START in Auto mode. The firmware also asks for "jar empty" and "pills loaded", but today these are internal flags that are always yes: no sensor is read.'
    },
    ending: 'user',
    timings: [],
    parts: allOff(elevatorAt('bottom')),
    problems: [
      {
        what: { es: 'START durante una emergencia', en: 'START during an emergency' },
        response: {
          es: 'Lo rechaza con ERROR:EMERGENCY_ACTIVE_CANNOT_START.',
          en: 'Refuses it with ERROR:EMERGENCY_ACTIVE_CANNOT_START.'
        }
      },
      {
        what: { es: 'START en modo Manual', en: 'START in Manual mode' },
        response: {
          es: 'Lo rechaza con ERROR:START_REQUIRES_AUTO.',
          en: 'Refuses it with ERROR:START_REQUIRES_AUTO.'
        }
      },
      {
        what: { es: 'Alguien aprieta el botón físico de inicio', en: 'Someone presses the physical start button' },
        response: {
          es: 'Solo lo informa (START:IGNORED_USE_UI). El lote se inicia desde la app.',
          en: 'It only reports it (START:IGNORED_USE_UI). A batch starts from the app.'
        }
      }
    ],
    messages: ['STATE:INICIO', 'ENTRY:INICIO', 'AUTO:STARTED']
  },
  {
    id: 'ASCENSOR',
    code: 'ASCENSOR',
    name: { es: 'Subida', en: 'Lift' },
    summary: {
      es: 'El elevador sube el frasco vacío hasta cerrarlo contra el molino.',
      en: 'The elevator raises the empty jar until it closes against the grinder.'
    },
    moves: {
      es: 'El motor paso a paso del elevador sube a la velocidad configurada (800 pasos/s por defecto).',
      en: 'The elevator stepper goes up at the set speed (800 steps/s by default).'
    },
    endsWhen: {
      es: 'El sensor de distancia ve el elevador arriba (100 mm o menos). Si no llega en elevUp, pasa a ERROR.',
      en: 'The distance sensor sees the elevator at the top (100 mm or less). If it does not arrive within elevUp, it goes to ERROR.'
    },
    ending: 'sensor',
    timings: [{ key: 'elevUp', ms: DEFAULTS.elevUp, role: { es: 'Tiempo máximo para llegar', en: 'Longest time to arrive' } }],
    parts: { ...allOff(elevatorAt('bottom')), elevator: { level: 'on', note: { es: 'Sube', en: 'Going up' } } },
    problems: [
      {
        what: { es: 'El elevador no llega arriba a tiempo', en: 'The elevator does not reach the top in time' },
        response: {
          es: 'Detiene el motor y pasa a ERROR con "ELEVADOR NO SUBIO".',
          en: 'Stops the motor and goes to ERROR with "ELEVADOR NO SUBIO".'
        }
      }
    ],
    messages: ['STATE:ASCENSOR', 'PROGRESS:ASCENSOR,4000', 'ELEVATOR:UP - SPEED:800', 'ELEVATOR:AT_TOP', 'ELEVATOR:REACHED_TOP']
  },
  {
    id: 'DOSIF',
    code: 'DOSIF',
    name: { es: 'Dosificación', en: 'Dose' },
    summary: {
      es: 'La rueda gira una ranura y una pastilla cae por el agujero sobre el plato de la balanza.',
      en: 'The wheel turns one slot and a pill falls through the hole onto the scale plate.'
    },
    moves: {
      es: `La rueda gira ${DOSE_STEPS} pasos, 1/21 de vuelta. Calculado del perfil del motor, tarda unos ${seconds(DOSE_TURN_MS, 'es')}.`,
      en: `The wheel turns ${DOSE_STEPS} steps, 1/21 of a turn. Worked out from the motor's profile, that takes about ${seconds(DOSE_TURN_MS, 'en')}.`
    },
    endsWhen: {
      es: 'El giro termina y después pasa settle (1,5 s), para que la pastilla se asiente. El tiempo cuenta desde el final del giro.',
      en: 'The turn finishes and then settle passes (1.5 s), so the pill comes to rest. The time counts from the end of the turn.'
    },
    ending: 'fixed',
    timings: [{ key: 'settle', ms: DEFAULTS.settle, role: { es: 'Espera tras el giro', en: 'Wait after the turn' } }],
    parts: { ...allOff(elevatorAt('top')), wheel: { level: 'on', note: { es: 'Gira una ranura', en: 'Turns one slot' } } },
    problems: [
      {
        what: { es: 'La ranura estaba vacía', en: 'The slot was empty' },
        response: {
          es: 'Nada lo detecta: la pastilla se cuenta igual. El informe muestra un peso de unos 0 g.',
          en: 'Nothing detects it: the pill is counted anyway. The report shows a weight of about 0 g.'
        }
      },
      {
        what: { es: 'Pausa a mitad del giro', en: 'Pause halfway through the turn' },
        response: {
          es: 'Al reanudar solo completa los pasos que faltaban, para no soltar una segunda pastilla.',
          en: 'On resume it only finishes the steps that were left, so no second pill drops.'
        }
      }
    ],
    messages: ['STATE:DOSIF', 'PILLS:0/10', 'DOSING:PILL_1', `DOSING:STEPS:${DOSE_STEPS}`, 'DOSING:COMPLETE', 'DOSING:COMPLETE_AND_SETTLED']
  },
  {
    id: 'PESAJE',
    code: 'PESAJE',
    name: { es: 'Pesaje', en: 'Weigh' },
    summary: {
      es: 'La celda de carga pesa la pastilla que está en el plato.',
      en: 'The load cell weighs the pill on the plate.'
    },
    moves: { es: 'Nada se mueve. Se lee la balanza.', en: 'Nothing moves. The scale is read.' },
    endsWhen: {
      es: 'La lectura queda estable durante 300 ms, o pasa weight (2 s), lo que ocurra primero.',
      en: 'The reading stays stable for 300 ms, or weight passes (2 s), whichever comes first.'
    },
    ending: 'sensor',
    timings: [{ key: 'weight', ms: DEFAULTS.weight, role: { es: 'Espera máxima', en: 'Longest wait' } }],
    parts: { ...allOff(elevatorAt('top')), scale: { level: 'on', note: { es: 'Leyendo el peso', en: 'Reading the weight' } } },
    problems: [
      {
        what: { es: 'El peso no se estabiliza', en: 'The weight never settles' },
        response: {
          es: 'Avisa con WARNING:WEIGHT_TIMEOUT y sigue con el traspaso.',
          en: 'Warns with WARNING:WEIGHT_TIMEOUT and carries on with the transfer.'
        }
      },
      {
        what: { es: 'No hay celda de carga', en: 'There is no load cell' },
        response: {
          es: 'Avisa con WARNING:NO_LOADCELL y espera el tiempo máximo.',
          en: 'Warns with WARNING:NO_LOADCELL and waits the longest time.'
        }
      },
      {
        what: { es: 'El peso es raro o casi cero', en: 'The weight is odd or near zero' },
        response: {
          es: 'El firmware no compara el peso con ningún límite. Solo lo informa.',
          en: 'The firmware does not compare the weight with any limit. It only reports it.'
        }
      }
    ],
    messages: ['STATE:PESAJE', 'WEIGHT:START', 'WEIGHT:0.2500g STABLE:YES TIMEOUT:NO ELAPSED:600', 'WEIGHT:STABLE', 'WARNING:WEIGHT_TIMEOUT']
  },
  {
    id: 'TRASPASO',
    code: 'TRASPASO',
    name: { es: 'Traspaso', en: 'Transfer' },
    summary: {
      es: 'Un solenoide empuja la pastilla fuera del plato: baja por la rampa y el caño hasta el frasco.',
      en: 'A solenoid pushes the pill off the plate: it goes down the chute and the pipe into the jar.'
    },
    moves: {
      es: 'El solenoide de traspaso queda energizado durante transfer.',
      en: 'The transfer solenoid stays energised for the transfer time.'
    },
    endsWhen: {
      es: 'Pasa transfer (1,2 s). Suma la pastilla y, si faltan, tara la balanza y vuelve a DOSIF. Si el lote está completo, sigue a MOLIENDA.',
      en: 'Transfer passes (1.2 s). It counts the pill and, if more are due, tares the scale and goes back to DOSIF. If the batch is full, it moves on to MOLIENDA.'
    },
    ending: 'fixed',
    timings: [
      { key: 'transfer', ms: DEFAULTS.transfer, role: { es: 'Duración del empuje', en: 'Length of the push' } },
      { key: 'transferMax', ms: DEFAULTS.transferMax, role: { es: 'Corte de protección', en: 'Protection cut-off' } }
    ],
    parts: {
      ...allOff(elevatorAt('top')),
      transfer: { level: 'on', note: { es: 'Empuja', en: 'Pushing' } },
      scale: { level: 'idle', note: { es: 'Se tara al final', en: 'Tared at the end' } }
    },
    problems: [
      {
        what: { es: 'El elevador no está arriba al entrar', en: 'The elevator is not at the top on entry' },
        response: {
          es: 'No activa el solenoide y pasa a ERROR con "ELEVADOR NO ARRIBA". Volver a subir dosificaría otra pastilla.',
          en: 'Does not fire the solenoid and goes to ERROR with "ELEVADOR NO ARRIBA". Going back up would dose another pill.'
        }
      },
      {
        what: { es: 'El solenoide queda encendido demasiado', en: 'The solenoid stays on too long' },
        response: {
          es: 'Lo apaga a los 10 s (SOLENOID:Transfer:TIMEOUT_PROTECTION).',
          en: 'Turns it off after 10 s (SOLENOID:Transfer:TIMEOUT_PROTECTION).'
        }
      }
    ],
    messages: ['STATE:TRASPASO', 'TRANSFER:OPEN', 'TRANSFER:CLOSED', 'PILLS:1/10', 'LOADCELL:AUTO_TARE', 'CYCLE:NEXT_PILL', 'CYCLE:ALL_PILLS_COMPLETE']
  },
  {
    id: 'MOLIENDA',
    code: 'MOLIENDA',
    name: { es: 'Molienda', en: 'Grind' },
    summary: {
      es: 'El molino convierte el lote entero en polvo, con el frasco cerrado arriba.',
      en: 'The grinder turns the whole batch into powder, with the jar closed at the top.'
    },
    moves: { es: 'El relé del molino lo enciende durante grind.', en: 'The grinder relay keeps it on for the grind time.' },
    endsWhen: { es: 'Pasa grind (5 s).', en: 'Grind passes (5 s).' },
    ending: 'fixed',
    timings: [
      { key: 'grind', ms: DEFAULTS.grind, role: { es: 'Duración de la molienda', en: 'Length of the grind' } },
      { key: 'grinderMax', ms: DEFAULTS.grinderMax, role: { es: 'Corte de protección', en: 'Protection cut-off' } }
    ],
    parts: { ...allOff(elevatorAt('top')), grinder: { level: 'on', note: { es: 'Muele', en: 'Grinding' } } },
    problems: [
      {
        what: { es: 'El elevador no está arriba al entrar', en: 'The elevator is not at the top on entry' },
        response: {
          es: 'No enciende el molino y pasa a ERROR con "ELEVADOR NO ARRIBA".',
          en: 'Does not start the grinder and goes to ERROR with "ELEVADOR NO ARRIBA".'
        }
      },
      {
        what: { es: 'El sensor ve que el frasco deja la posición de arriba', en: 'The sensor sees the jar leave the top' },
        response: {
          es: 'Apaga el molino y pasa a ERROR con "ELEVADOR NO ARRIBA".',
          en: 'Stops the grinder and goes to ERROR with "ELEVADOR NO ARRIBA".'
        }
      },
      {
        what: { es: 'grind es mayor que el máximo del molino (30 s)', en: 'Grind is longer than the grinder maximum (30 s)' },
        response: {
          es: 'La protección apaga el molino a los 30 s, pero la etapa sigue hasta que pasa grind.',
          en: 'The protection turns the grinder off at 30 s, but the stage goes on until grind has passed.'
        }
      }
    ],
    messages: ['STATE:MOLIENDA', 'PROGRESS:MOLIENDA,5000', 'GRINDER:ON', 'GRINDER:OFF']
  },
  {
    id: 'DESCARGA',
    code: 'DESCARGA',
    name: { es: 'Bajada', en: 'Lower' },
    summary: {
      es: 'El elevador baja el frasco con el polvo hasta la posición de tapado.',
      en: 'The elevator lowers the jar with the powder to the capping position.'
    },
    moves: { es: 'El motor del elevador baja.', en: 'The elevator stepper goes down.' },
    endsWhen: {
      es: 'El sensor ve el elevador abajo (300 mm o más). Si no llega en elevDown, pasa a ERROR.',
      en: 'The sensor sees the elevator at the bottom (300 mm or more). If it does not arrive within elevDown, it goes to ERROR.'
    },
    ending: 'sensor',
    timings: [{ key: 'elevDown', ms: DEFAULTS.elevDown, role: { es: 'Tiempo máximo para llegar', en: 'Longest time to arrive' } }],
    parts: { ...allOff(elevatorAt('top')), elevator: { level: 'on', note: { es: 'Baja', en: 'Going down' } } },
    problems: [
      {
        what: { es: 'El elevador no llega abajo a tiempo', en: 'The elevator does not reach the bottom in time' },
        response: {
          es: 'Detiene el motor y pasa a ERROR con "ELEVADOR NO BAJO".',
          en: 'Stops the motor and goes to ERROR with "ELEVADOR NO BAJO".'
        }
      }
    ],
    messages: ['STATE:DESCARGA', 'ELEVATOR:DOWN - SPEED:800', 'ELEVATOR:AT_BOTTOM', 'ERROR:ELEVATOR_DOWN_TIMEOUT_NOT_AT_BOTTOM']
  },
  {
    id: 'CIERRE',
    code: 'CIERRE',
    name: { es: 'Tapado', en: 'Cap' },
    summary: {
      es: 'Un segundo solenoide empuja una tapa de la pila sobre el frasco.',
      en: 'A second solenoid pushes a lid from the stack onto the jar.'
    },
    moves: { es: 'El solenoide de tapa queda energizado durante cap.', en: 'The cap solenoid stays energised for the cap time.' },
    endsWhen: { es: 'Pasa cap (2,5 s).', en: 'Cap passes (2.5 s).' },
    ending: 'fixed',
    timings: [
      { key: 'cap', ms: DEFAULTS.cap, role: { es: 'Duración del empuje', en: 'Length of the push' } },
      { key: 'capMax', ms: DEFAULTS.capMax, role: { es: 'Corte de protección', en: 'Protection cut-off' } }
    ],
    parts: { ...allOff(elevatorAt('bottom')), cap: { level: 'on', note: { es: 'Empuja la tapa', en: 'Pushing the lid' } } },
    problems: [
      {
        what: { es: 'La tapa no queda puesta', en: 'The lid does not go on' },
        response: {
          es: 'Nada lo detecta: el firmware no tiene sensor de tapa.',
          en: 'Nothing detects it: the firmware has no lid sensor.'
        }
      },
      {
        what: { es: 'cap es mayor que 10 s', en: 'Cap is longer than 10 s' },
        response: {
          es: 'La protección apaga el solenoide a los 10 s; la etapa sigue hasta que pasa cap.',
          en: 'The protection turns the solenoid off at 10 s; the stage goes on until cap has passed.'
        }
      }
    ],
    messages: ['STATE:CIERRE', 'CAP:PUSHED', 'CAP:RETRACTED']
  },
  {
    id: 'RETIRO',
    code: 'RETIRO',
    name: { es: 'Retiro', en: 'Remove' },
    summary: {
      es: 'El lote está listo. La máquina espera que alguien saque el frasco.',
      en: 'The batch is ready. The machine waits for someone to take the jar.'
    },
    moves: { es: 'Nada. Al entrar apaga todo.', en: 'Nothing. On entry it turns everything off.' },
    endsWhen: {
      es: 'Llega un reset desde la app. Entonces vuelve a INICIO con la cuenta en cero.',
      en: 'A reset arrives from the app. It then goes back to INICIO with the count at zero.'
    },
    ending: 'user',
    timings: [],
    parts: allOff(elevatorAt('bottom')),
    problems: [
      {
        what: { es: 'Nadie saca el frasco', en: 'Nobody takes the jar' },
        response: { es: 'Espera sin límite de tiempo.', en: 'It waits with no time limit.' }
      }
    ],
    messages: ['STATE:RETIRO', 'CYCLE:COMPLETE', 'CYCLE:TOTAL_PILLS:10']
  },
  {
    id: 'ERROR',
    code: 'ERROR',
    name: { es: 'Error', en: 'Error' },
    summary: {
      es: 'Algo salió de lo esperado con el elevador. Todo se detiene y el lote no sigue.',
      en: 'Something went wrong with the elevator. Everything stops and the batch does not go on.'
    },
    moves: { es: 'Nada. Al entrar apaga cada parte.', en: 'Nothing. On entry it stops every part.' },
    endsWhen: {
      es: 'Llega un reset. Vuelve a INICIO y el lote se pierde.',
      en: 'A reset arrives. It goes back to INICIO and the batch is dropped.'
    },
    ending: 'user',
    timings: [],
    parts: allOff(elevatorAt('unknown')),
    problems: [
      {
        what: { es: 'ELEVADOR NO SUBIO', en: 'ELEVADOR NO SUBIO' },
        response: { es: 'Desde ASCENSOR: no llegó arriba a tiempo.', en: 'From ASCENSOR: it did not reach the top in time.' }
      },
      {
        what: { es: 'ELEVADOR NO ARRIBA', en: 'ELEVADOR NO ARRIBA' },
        response: {
          es: 'Desde TRASPASO o MOLIENDA: el sensor no lo ve arriba.',
          en: 'From TRASPASO or MOLIENDA: the sensor does not see it at the top.'
        }
      },
      {
        what: { es: 'ELEVADOR NO BAJO', en: 'ELEVADOR NO BAJO' },
        response: { es: 'Desde DESCARGA: no llegó abajo a tiempo.', en: 'From DESCARGA: it did not reach the bottom in time.' }
      }
    ],
    messages: ['STATE:ERROR', 'ERROR:ELEVADOR NO SUBIO', 'ERROR:ELEVATOR_TIMEOUT_NOT_AT_TOP'],
    side: true
  },
  {
    id: 'PAUSE',
    code: 'PAUSE · RESUME',
    name: { es: 'Pausa', en: 'Pause' },
    summary: {
      es: 'La app envía PAUSE, o alguien pasa a modo Manual. La etapa queda congelada y todo se apaga.',
      en: 'The app sends PAUSE, or someone switches to Manual. The stage is frozen and everything turns off.'
    },
    moves: { es: 'Nada.', en: 'Nothing.' },
    endsWhen: {
      es: 'RESUME repite la etapa desde su comienzo, salvo un giro de la rueda ya empezado, que solo se completa. STOP cancela el lote.',
      en: 'RESUME repeats the stage from its beginning, except a wheel turn already started, which is only finished. STOP cancels the batch.'
    },
    ending: 'user',
    timings: [],
    parts: allOff(elevatorAt('unknown')),
    problems: [
      {
        what: { es: 'Pausa en INICIO, RETIRO o ERROR', en: 'Pause in INICIO, RETIRO or ERROR' },
        response: { es: 'No hace nada: no hay nada que pausar.', en: 'Does nothing: there is nothing to pause.' }
      },
      {
        what: { es: 'Se movió el elevador o la rueda durante la pausa', en: 'The elevator or wheel was moved during the pause' },
        response: {
          es: 'El firmware no lo sabe. Hay que volver a dejarlo como estaba, o cancelar el lote.',
          en: 'The firmware does not know. Put it back as it was, or cancel the batch.'
        }
      }
    ],
    messages: ['PAUSED:1', 'PAUSED_FROM:PESAJE', 'AUTO:PAUSED', 'PAUSED:0', 'RESUMING:PESAJE', 'AUTO:RESUMED'],
    side: true
  },
  {
    id: 'EMERGENCY',
    code: 'EMERGENCY',
    name: { es: 'Emergencia', en: 'Emergency' },
    summary: {
      es: 'Se aprieta el botón de emergencia. Todo se apaga, el lote queda en pausa y nada se puede mover hasta un reset.',
      en: 'The emergency button is pressed. Everything turns off, the batch is paused and nothing can move until a reset.'
    },
    moves: { es: 'Nada.', en: 'Nothing.' },
    endsWhen: {
      es: 'Soltar el botón no reinicia nada. Hace falta un RESET, que se rechaza mientras el botón sigue apretado, y que termina el lote.',
      en: 'Releasing the button restarts nothing. It takes a RESET, which is refused while the button is still pressed, and which ends the batch.'
    },
    ending: 'user',
    timings: [],
    parts: allOff(elevatorAt('unknown')),
    problems: [
      {
        what: { es: 'Órdenes que mueven algo', en: 'Commands that move something' },
        response: {
          es: 'Se rechazan con ERROR:EMERGENCY_ACTIVE_CANNOT_MOVE, también RESUME.',
          en: 'They are refused with ERROR:EMERGENCY_ACTIVE_CANNOT_MOVE, RESUME included.'
        }
      },
      {
        what: { es: 'El botón se lee unas 20 veces por segundo', en: 'The button is read about 20 times per second' },
        response: {
          es: 'Mientras se tara la balanza, la parada puede llegar hasta un segundo tarde. El botón debe cortar también la alimentación.',
          en: 'While the scale is tared, the stop can come up to a second late. The button must also cut the power.'
        }
      }
    ],
    messages: ['EMERGENCY:BUTTON_PRESSED', 'EMERGENCY:ACTIVATED', 'EMERGENCY:BUTTON_RELEASED', 'ERROR:RESET_BLOCKED_BUTTON_PRESSED'],
    side: true
  },
  {
    id: 'RESET',
    code: 'RESET · STOP',
    name: { es: 'Reset y cancelar', en: 'Reset and cancel' },
    summary: {
      es: 'RESET, STOP y EMERGENCY_STOP vuelven a INICIO desde cualquier etapa, con la cuenta en cero. Ninguno mueve la máquina.',
      en: 'RESET, STOP and EMERGENCY_STOP go back to INICIO from any stage, with the count at zero. None of them moves the machine.'
    },
    moves: { es: 'Nada: apagan todo.', en: 'Nothing: they turn everything off.' },
    endsWhen: {
      es: 'Inmediato. RESET además libera la emergencia y da por hecho que el elevador está abajo, sin comprobarlo.',
      en: 'At once. RESET also clears the emergency and assumes the elevator is at the bottom, without checking.'
    },
    ending: 'none',
    timings: [],
    parts: allOff(elevatorAt('unknown')),
    problems: [
      {
        what: { es: 'El elevador quedó arriba', en: 'The elevator was left at the top' },
        response: {
          es: 'Tras un RESET el firmware lo cree abajo. Hay que bajarlo a mano antes del próximo lote.',
          en: 'After a RESET the firmware thinks it is at the bottom. Lower it by hand before the next batch.'
        }
      }
    ],
    messages: ['SYSTEM:RESET_COMPLETE', 'PILLS:0/0', 'ELEVATOR:RESET_TO_BOTTOM', 'AUTO:STOPPED', 'EMERGENCY:STOPPED'],
    side: true
  }
]

export const nodeById = (id: NodeId): Node => NODES.find((node) => node.id === id)!

/** The stages of one batch, in order */
export const BATCH_STAGES: StageId[] = ['INICIO', 'ASCENSOR', 'DOSIF', 'PESAJE', 'TRASPASO', 'MOLIENDA', 'DESCARGA', 'CIERRE', 'RETIRO']

// ------------------------------------------------------------------ one batch, in time

export interface TimingSettings {
  pills: number
  settle: number
  weight: number
  transfer: number
  grind: number
  cap: number
  elevUp: number
  elevDown: number
  /** Estimates */
  travel: number
  weighing: number
}

export const defaultSettings = (): TimingSettings => ({
  pills: 3,
  settle: DEFAULTS.settle,
  weight: DEFAULTS.weight,
  transfer: DEFAULTS.transfer,
  grind: DEFAULTS.grind,
  cap: DEFAULTS.cap,
  elevUp: DEFAULTS.elevUp,
  elevDown: DEFAULTS.elevDown,
  travel: ESTIMATES.elevatorTravel,
  weighing: ESTIMATES.weighing
})

export type Row = 'stage' | PartId
/** `fixed`: a firmware timer. `estimate`: until a sensor says so, or a worked-out duration. */
export type Kind = 'fixed' | 'estimate'

export interface Segment {
  row: Row
  start: number
  end: number
  kind: Kind
  label: string
  stage: StageId
  pill?: number
}

export interface Batch {
  segments: Segment[]
  total: number
  estimated: number
  warnings: { id: string; text: Text }[]
}

/**
 * Lays out one batch, from START to RETIRO, using the firmware's rules:
 * the dose settle counts from the end of the turn, the weighing ends when stable or at its
 * limit, every pill but the last is followed by a 100 ms pause and a tare that blocks the
 * loop, and the grinder and cap solenoid are cut off by their protection limits.
 */
export function layOutBatch(s: TimingSettings): Batch {
  const segments: Segment[] = []
  const warnings: Batch['warnings'] = []
  let t = 0
  let estimated = 0
  const add = (row: Row, length: number, kind: Kind, label: string, stage: StageId, pill?: number): void => {
    if (length <= 0) return
    segments.push({ row, start: t, end: t + length, kind, label, stage, pill })
  }
  const stage = (id: StageId, length: number, kind: Kind, pill?: number): void => add('stage', length, kind, id, id, pill)

  // ASCENSOR: until the sensor sees the top, or ERROR at elevUp
  const up = Math.min(s.travel, s.elevUp)
  if (s.travel >= s.elevUp) {
    warnings.push({
      id: 'up',
      text: {
        es: 'Con estos valores el elevador no llega arriba antes de elevUp: el firmware pararía en ERROR (ELEVADOR NO SUBIO).',
        en: 'With these values the elevator does not reach the top before elevUp: the firmware would stop in ERROR (ELEVADOR NO SUBIO).'
      }
    })
  }
  stage('ASCENSOR', up, 'estimate')
  add('elevator', up, 'estimate', 'up', 'ASCENSOR')
  estimated += up
  t += up

  for (let pill = 1; pill <= s.pills; pill++) {
    // DOSIF: a tare left over from the last pill blocks the loop first, then the turn, then settle
    const tare = pill > 1 ? ESTIMATES.tare : 0
    const dosif = tare + DOSE_TURN_MS + s.settle
    const dosifStart = t
    if (tare) {
      add('scale', tare, 'estimate', 'tare', 'DOSIF', pill)
      estimated += tare
    }
    t += tare
    add('wheel', DOSE_TURN_MS, 'estimate', 'turn', 'DOSIF', pill)
    estimated += DOSE_TURN_MS
    t = dosifStart
    // The stage row: the part before the settle timer is an estimate, the settle is fixed
    stage('DOSIF', tare + DOSE_TURN_MS, 'estimate', pill)
    t += tare + DOSE_TURN_MS
    stage('DOSIF', s.settle, 'fixed', pill)
    t = dosifStart + dosif

    // PESAJE: until stable, or the weight limit
    const weigh = Math.min(s.weighing, s.weight)
    const timedOut = s.weighing >= s.weight
    stage('PESAJE', weigh, timedOut ? 'fixed' : 'estimate', pill)
    add('scale', weigh, timedOut ? 'fixed' : 'estimate', 'weigh', 'PESAJE', pill)
    if (!timedOut) estimated += weigh
    t += weigh

    // TRASPASO: the transfer timer, then a fixed 100 ms before the tare
    const transfer = s.transfer
    const solenoidOn = Math.min(transfer, DEFAULTS.transferMax)
    add('transfer', solenoidOn, 'fixed', 'push', 'TRASPASO', pill)
    const pause = pill < s.pills ? ESTIMATES.tarePause : 0
    stage('TRASPASO', transfer + pause, 'fixed', pill)
    t += transfer + pause
  }

  if (s.weighing >= s.weight) {
    warnings.push({
      id: 'weight',
      text: {
        es: 'La lectura no se estabiliza antes de weight: el firmware avisa (WARNING:WEIGHT_TIMEOUT) y sigue igual.',
        en: 'The reading does not settle before weight: the firmware warns (WARNING:WEIGHT_TIMEOUT) and carries on.'
      }
    })
  }

  // MOLIENDA: the grind timer, with the grinder cut off by its protection limit
  stage('MOLIENDA', s.grind, 'fixed')
  add('grinder', Math.min(s.grind, DEFAULTS.grinderMax), 'fixed', 'grind', 'MOLIENDA')
  if (s.grind > DEFAULTS.grinderMax) {
    warnings.push({
      id: 'grind',
      text: {
        es: 'grind supera los 30 s del corte de protección: el molino se apaga a los 30 s y la etapa sigue esperando.',
        en: 'Grind is longer than the 30 s protection limit: the grinder stops at 30 s and the stage keeps waiting.'
      }
    })
  }
  t += s.grind

  // DESCARGA: until the sensor sees the bottom, or ERROR at elevDown
  const down = Math.min(s.travel, s.elevDown)
  if (s.travel >= s.elevDown) {
    warnings.push({
      id: 'down',
      text: {
        es: 'Con estos valores el elevador no llega abajo antes de elevDown: el firmware pararía en ERROR (ELEVADOR NO BAJO).',
        en: 'With these values the elevator does not reach the bottom before elevDown: the firmware would stop in ERROR (ELEVADOR NO BAJO).'
      }
    })
  }
  stage('DESCARGA', down, 'estimate')
  add('elevator', down, 'estimate', 'down', 'DESCARGA')
  estimated += down
  t += down

  // CIERRE: the cap timer, with the solenoid cut off by its protection limit
  stage('CIERRE', s.cap, 'fixed')
  add('cap', Math.min(s.cap, DEFAULTS.capMax), 'fixed', 'push', 'CIERRE')
  if (s.cap > DEFAULTS.capMax) {
    warnings.push({
      id: 'cap',
      text: {
        es: 'cap supera los 10 s del corte de protección: el solenoide se apaga a los 10 s y la etapa sigue esperando.',
        en: 'Cap is longer than the 10 s protection limit: the solenoid turns off at 10 s and the stage keeps waiting.'
      }
    })
  }
  t += s.cap

  return { segments, total: t, estimated, warnings }
}
