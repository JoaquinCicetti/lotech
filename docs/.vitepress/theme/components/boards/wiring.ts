// Every connection of the machine, in one place. The drawings, the interactive overview and
// the pin tables on the wiring page are all generated from this file.
//
// Where a fact comes from matters, because this is read by someone about to wire a machine:
//   'code' – the firmware says so (controller/src/config.h, hardware.cpp, main.cpp)
//   'docs' – only docs/reference/hardware.md says so; not checked against the machine
//   'tbc'  – nobody says so; drawn so the picture is complete, to confirm on the real machine
// Anything that is not 'code' is drawn dashed and labelled "to confirm".

import type { Localized } from '../../i18n'

export type Source = 'code' | 'docs' | 'tbc'
export type Subsystem = 'motion' | 'weighing' | 'sensing' | 'power' | 'ui'

export const subsystemOrder: Subsystem[] = ['motion', 'weighing', 'sensing', 'power', 'ui']

export const subsystems: Record<Subsystem, { label: Localized }> = {
  motion: { label: { es: 'Movimiento', en: 'Motion' } },
  weighing: { label: { es: 'Pesaje', en: 'Weighing' } },
  sensing: { label: { es: 'Sensores', en: 'Sensing' } },
  power: { label: { es: 'Energía y seguridad', en: 'Power and safety' } },
  ui: { label: { es: 'Interfaz', en: 'User interface' } }
}

export const sourceLabel: Record<Source, Localized> = {
  code: { es: 'Del firmware', en: 'From the firmware' },
  docs: { es: 'Según hardware.md, por confirmar', en: 'From hardware.md, to confirm' },
  tbc: { es: 'Por confirmar', en: 'To confirm' }
}

export type PartKind =
  | 'mega'
  | 'driver'
  | 'stepper'
  | 'mosfet'
  | 'solenoid'
  | 'relay'
  | 'grinder'
  | 'mains'
  | 'hx711'
  | 'loadcell'
  | 'vl53'
  | 'button'
  | 'sensor'
  | 'oled'
  | 'ledstrip'
  | 'pc'
  | 'psu'
  | 'buck'
  | 'net'

export interface Part {
  id: string
  kind: PartKind
  name: Localized
  /** Model or value, when known */
  model?: Localized
  subsystem: Subsystem
  /** Where we know the part exists from */
  source: Source
  /** Where the model name comes from, if different */
  modelSource?: Source
  /** Mains voltage on this part */
  mains?: boolean
  role: Localized
}

export interface End {
  part: string
  pin: string
}

export interface Conn {
  id: string
  from: End
  to: End
  signal: string
  subsystem: Subsystem
  voltage: Localized
  source: Source
  /** What the firmware does with it */
  firmware: Localized
  notes?: Localized
  /** Where in the code or docs */
  ref?: string
  /** Defined in the code but not driven: drawn as a short stub */
  reserved?: boolean
  mains?: boolean
}

const same = (s: string): Localized => ({ es: s, en: s })

export const parts: Part[] = [
  {
    id: 'mega',
    kind: 'mega',
    name: same('Arduino Mega 2560'),
    subsystem: 'ui',
    source: 'code',
    role: { es: 'El controlador. Corre el firmware de controller/.', en: 'The controller. Runs the firmware in controller/.' }
  },
  {
    id: 'drvElev',
    kind: 'driver',
    name: { es: 'Driver del elevador', en: 'Elevator driver' },
    model: same('TMC2208'),
    modelSource: 'docs',
    subsystem: 'motion',
    source: 'code',
    role: {
      es: 'Driver de motor paso a paso con entradas STEP/DIR (AccelStepper en modo DRIVER).',
      en: 'Stepper driver with STEP/DIR inputs (AccelStepper in DRIVER mode).'
    }
  },
  {
    id: 'motElev',
    kind: 'stepper',
    name: { es: 'Motor del elevador', en: 'Elevator motor' },
    model: same('NEMA 17'),
    modelSource: 'docs',
    subsystem: 'motion',
    source: 'code',
    role: { es: 'Sube el frasco hasta el molinillo y lo baja.', en: 'Raises the jar to the grinder and lowers it.' }
  },
  {
    id: 'drvDose',
    kind: 'driver',
    name: { es: 'Driver de la dosificadora', en: 'Dosing driver' },
    model: same('TMC2208'),
    modelSource: 'docs',
    subsystem: 'motion',
    source: 'code',
    role: {
      es: 'Driver de motor paso a paso con entradas STEP/DIR (AccelStepper en modo DRIVER).',
      en: 'Stepper driver with STEP/DIR inputs (AccelStepper in DRIVER mode).'
    }
  },
  {
    id: 'motDose',
    kind: 'stepper',
    name: { es: 'Motor de la rueda dosificadora', en: 'Dosing wheel motor' },
    model: same('NEMA 17'),
    modelSource: 'docs',
    subsystem: 'motion',
    source: 'code',
    role: { es: 'Gira la rueda que suelta una pastilla por vez.', en: 'Turns the wheel that releases one pill at a time.' }
  },
  {
    id: 'mosTransfer',
    kind: 'mosfet',
    name: { es: 'MOSFET de transferencia', en: 'Transfer MOSFET' },
    subsystem: 'motion',
    source: 'docs',
    role: {
      es: 'Conmuta el solenoide de transferencia desde el pin 10. El módulo exacto está por confirmar.',
      en: 'Switches the transfer solenoid from pin 10. The exact module is to confirm.'
    }
  },
  {
    id: 'solTransfer',
    kind: 'solenoid',
    name: { es: 'Solenoide de transferencia', en: 'Transfer solenoid' },
    model: { es: '12 V', en: '12 V' },
    modelSource: 'docs',
    subsystem: 'motion',
    source: 'code',
    role: { es: 'Pasa la pastilla de la balanza al molinillo.', en: 'Moves the pill from the scale to the grinder.' }
  },
  {
    id: 'mosCap',
    kind: 'mosfet',
    name: { es: 'MOSFET de la tapa', en: 'Cap MOSFET' },
    subsystem: 'motion',
    source: 'docs',
    role: {
      es: 'Conmuta el solenoide de la tapa desde el pin 11. El módulo exacto está por confirmar.',
      en: 'Switches the cap solenoid from pin 11. The exact module is to confirm.'
    }
  },
  {
    id: 'solCap',
    kind: 'solenoid',
    name: { es: 'Solenoide de la tapa', en: 'Cap solenoid' },
    model: { es: '12 V', en: '12 V' },
    modelSource: 'docs',
    subsystem: 'motion',
    source: 'code',
    role: { es: 'Presiona la tapa del frasco.', en: 'Presses the cap onto the jar.' }
  },
  {
    id: 'relay',
    kind: 'relay',
    name: { es: 'Módulo de relé', en: 'Relay module' },
    subsystem: 'motion',
    source: 'code',
    role: {
      es: 'Enciende el motor de CA del molinillo. Separa el lado de 5 V del lado de red.',
      en: 'Switches the grinder’s AC motor. Separates the 5 V side from the mains side.'
    }
  },
  {
    id: 'grinder',
    kind: 'grinder',
    name: { es: 'Motor del molinillo', en: 'Grinder motor' },
    model: { es: 'Motor de CA', en: 'AC motor' },
    subsystem: 'motion',
    source: 'code',
    mains: true,
    role: { es: 'Muele la pastilla. Funciona con tensión de red.', en: 'Grinds the pill. Runs on mains voltage.' }
  },
  {
    id: 'mains',
    kind: 'mains',
    name: { es: 'Red eléctrica', en: 'Mains' },
    model: { es: 'Tensión por confirmar', en: 'Voltage to confirm' },
    subsystem: 'power',
    source: 'docs',
    mains: true,
    role: {
      es: 'Alimenta el molinillo (a través del relé) y la fuente de 12 V. La conexión a tierra está por confirmar.',
      en: 'Feeds the grinder (through the relay) and the 12 V supply. The earth connection is to confirm.'
    }
  },
  {
    id: 'hx711',
    kind: 'hx711',
    name: { es: 'Amplificador HX711', en: 'HX711 amplifier' },
    subsystem: 'weighing',
    source: 'code',
    role: {
      es: 'Convierte la señal de la celda de carga en números para el Arduino.',
      en: 'Turns the load cell’s signal into numbers for the Arduino.'
    }
  },
  {
    id: 'loadcell',
    kind: 'loadcell',
    name: { es: 'Celda de carga', en: 'Load cell' },
    subsystem: 'weighing',
    source: 'code',
    role: { es: 'La balanza que pesa cada pastilla.', en: 'The scale that weighs each pill.' }
  },
  {
    id: 'vl53',
    kind: 'vl53',
    name: { es: 'Sensor de distancia VL53L0X', en: 'VL53L0X distance sensor' },
    subsystem: 'sensing',
    source: 'code',
    role: {
      es: 'Montado arriba del recorrido del elevador: una distancia menor quiere decir más arriba.',
      en: 'Mounted above the elevator’s travel: a smaller distance means higher.'
    }
  },
  {
    id: 'sensJar',
    kind: 'sensor',
    name: { es: 'Sensor de frasco (reservado)', en: 'Jar sensor (reserved)' },
    subsystem: 'sensing',
    source: 'tbc',
    role: {
      es: 'Pin reservado para un sensor futuro. Hoy el valor lo manda la app.',
      en: 'Pin reserved for a future sensor. Today the app sends the value.'
    }
  },
  {
    id: 'sensPills',
    kind: 'sensor',
    name: { es: 'Sensor de pastillas (reservado)', en: 'Pills sensor (reserved)' },
    subsystem: 'sensing',
    source: 'tbc',
    role: {
      es: 'Pin reservado para un sensor futuro. Hoy el valor lo manda la app.',
      en: 'Pin reserved for a future sensor. Today the app sends the value.'
    }
  },
  {
    id: 'btnStart',
    kind: 'button',
    name: { es: 'Botón de inicio', en: 'Start button' },
    subsystem: 'ui',
    source: 'code',
    role: {
      es: 'Se informa a la app, pero no inicia un lote: eso se hace desde la app.',
      en: 'Reported to the app, but it does not start a batch: that is done from the app.'
    }
  },
  {
    id: 'btnStop',
    kind: 'button',
    name: { es: 'Botón de emergencia', en: 'Emergency button' },
    subsystem: 'power',
    source: 'code',
    role: {
      es: 'Detiene todo y bloquea la máquina hasta Restablecer. Hoy es solo una entrada del firmware: ver Hardware.',
      en: 'Stops everything and blocks the machine until Restablecer. Today it is only a firmware input: see Hardware.'
    }
  },
  {
    id: 'oled',
    kind: 'oled',
    name: { es: 'Pantalla OLED', en: 'OLED display' },
    model: { es: '0,96", 128×64, SPI, SSD1306', en: '0.96", 128×64, SPI, SSD1306' },
    modelSource: 'code',
    subsystem: 'ui',
    source: 'code',
    role: { es: 'Muestra el estado, el lote y el peso.', en: 'Shows the state, the batch and the weight.' }
  },
  {
    id: 'leds',
    kind: 'ledstrip',
    name: { es: 'Tira de LED', en: 'LED strip' },
    model: { es: 'WS2812B, 30 LED', en: 'WS2812B, 30 LEDs' },
    modelSource: 'code',
    subsystem: 'ui',
    source: 'code',
    role: { es: 'Ilumina la máquina e indica el estado.', en: 'Lights the machine and shows its status.' }
  },
  {
    id: 'pc',
    kind: 'pc',
    name: { es: 'Computadora con la app', en: 'Computer with the app' },
    subsystem: 'ui',
    source: 'code',
    role: { es: 'La app Lotech, conectada por USB.', en: 'The Lotech app, connected over USB.' }
  },
  {
    id: 'psu12',
    kind: 'psu',
    name: { es: 'Fuente de 12 V', en: '12 V supply' },
    model: { es: '12 V, 6 A', en: '12 V, 6 A' },
    modelSource: 'docs',
    subsystem: 'power',
    source: 'docs',
    role: {
      es: 'Alimenta los drivers, los solenoides y el conversor de 5 V.',
      en: 'Feeds the drivers, the solenoids and the 5 V converter.'
    }
  },
  {
    id: 'buck',
    kind: 'buck',
    name: { es: 'Conversor a 5 V', en: '5 V converter' },
    model: same('LM2596'),
    modelSource: 'docs',
    subsystem: 'power',
    source: 'docs',
    role: {
      es: 'Baja los 12 V a 5 V para el Arduino y la tira de LED.',
      en: 'Steps 12 V down to 5 V for the Arduino and the LED strip.'
    }
  },
  {
    id: 'gnd',
    kind: 'net',
    name: { es: 'GND común', en: 'Common ground' },
    subsystem: 'power',
    source: 'docs',
    role: {
      es: 'Todas las masas unidas: Arduino, fuentes, drivers, módulos y tira de LED.',
      en: 'All grounds joined: Arduino, supplies, drivers, modules and LED strip.'
    }
  }
]

// ---------------------------------------------------------------------------------------
// Connections
// ---------------------------------------------------------------------------------------

const logic5: Localized = { es: 'Lógica de 5 V', en: '5 V logic' }
const v12: Localized = { es: '12 V', en: '12 V' }
const v5: Localized = { es: '5 V', en: '5 V' }
const gnd: Localized = { es: '0 V (masa)', en: '0 V (ground)' }
const vUnknown: Localized = { es: 'Por confirmar', en: 'To confirm' }
const vMains: Localized = { es: 'Tensión de red, por confirmar', en: 'Mains voltage, to confirm' }
const noFirmware: Localized = { es: 'El firmware no la ve.', en: 'The firmware does not see it.' }
const joinGrounds: Localized = {
  es: 'hardware.md: unir todas las masas.',
  en: 'hardware.md: join all the grounds.'
}

function driverConns(drv: 'drvElev' | 'drvDose', mot: 'motElev' | 'motDose', pins: [string, string, string, string]): Conn[] {
  const [step, dir, ms1, ms2] = pins
  const elev = drv === 'drvElev'
  const n = elev ? 'MOTOR1' : 'MOTOR2'
  const coil = (p: string): Conn => ({
    id: `${drv}-${p}`,
    from: { part: drv, pin: p },
    to: { part: mot, pin: p },
    signal: `${p}`,
    subsystem: 'motion',
    voltage: { es: 'Corriente de bobina, la fija el driver', en: 'Coil current, set by the driver' },
    source: 'docs',
    firmware: noFirmware,
    notes: {
      es: 'Identificar los pares de bobinas del motor antes de conectar. Ajustar el límite de corriente del driver.',
      en: 'Find the motor’s coil pairs before connecting. Set the driver’s current limit.'
    }
  })
  const ms = (pin: string, msPin: 'MS1' | 'MS2'): Conn => ({
    id: `${drv}-${msPin}-reserved`,
    from: { part: 'mega', pin },
    to: { part: drv, pin: msPin },
    signal: msPin,
    subsystem: 'motion',
    voltage: logic5,
    source: 'tbc',
    reserved: true,
    firmware: {
      es: `Definido como ${n}_${msPin}_PIN, pero el firmware nunca lo configura ni lo escribe.`,
      en: `Defined as ${n}_${msPin}_PIN, but the firmware never sets it up or writes it.`
    },
    notes: {
      es: 'Reservado. No está claro si hay un cable: el micropaso lo fija el cableado del driver.',
      en: 'Reserved. Whether a wire is fitted is unclear: the driver’s wiring sets the microstepping.'
    },
    ref: `config.h · ${n}_${msPin}_PIN`
  })
  const toGnd = (pin: string, why: Localized): Conn => ({
    id: `${drv}-${pin}-gnd`,
    from: { part: drv, pin },
    to: { part: 'gnd', pin: 'GND' },
    signal: pin,
    subsystem: 'motion',
    voltage: gnd,
    source: 'docs',
    firmware: noFirmware,
    notes: why
  })
  return [
    {
      id: `${drv}-step`,
      from: { part: 'mega', pin: step },
      to: { part: drv, pin: 'STEP' },
      signal: 'STEP',
      subsystem: 'motion',
      voltage: logic5,
      source: 'code',
      firmware: elev
        ? {
            es: 'AccelStepper da un pulso por paso. 1600 pasos por vuelta (1/8). Velocidad 100–2000 pasos/s, 800 por defecto; aceleración 500 pasos/s².',
            en: 'AccelStepper sends one pulse per step. 1600 steps per turn (1/8). Speed 100–2000 steps/s, 800 by default; acceleration 500 steps/s².'
          }
        : {
            es: 'AccelStepper da un pulso por paso y avanza la rueda una división (360° / divisiones). 800 pasos/s por defecto, máximo 2000; aceleración 800 pasos/s².',
            en: 'AccelStepper sends one pulse per step and moves the wheel one division (360° / divisions). 800 steps/s by default, 2000 at most; acceleration 800 steps/s².'
          },
      ref: `config.h · ${n}_STEP_PIN`
    },
    {
      id: `${drv}-dir`,
      from: { part: 'mega', pin: dir },
      to: { part: drv, pin: 'DIR' },
      signal: 'DIR',
      subsystem: 'motion',
      voltage: logic5,
      source: 'code',
      firmware: elev
        ? { es: 'Sentido de giro: subir o bajar el elevador.', en: 'Direction: raise or lower the elevator.' }
        : { es: 'Sentido de giro de la rueda.', en: 'Direction of the wheel.' },
      ref: `config.h · ${n}_DIR_PIN`
    },
    ms(ms1, 'MS1'),
    ms(ms2, 'MS2'),
    toGnd('EN', {
      es: 'hardware.md: EN tiene que estar en bajo para que el motor ande. El firmware no lo controla.',
      en: 'hardware.md: EN has to be low for the motor to run. The firmware does not control it.'
    }),
    toGnd('MS1', {
      es: 'hardware.md: en un TMC2208, MS1 y MS2 en bajo es 1/8, lo que el firmware supone (1600 pasos por vuelta).',
      en: 'hardware.md: on a TMC2208, MS1 and MS2 low is 1/8, which the firmware assumes (1600 steps per turn).'
    }),
    toGnd('MS2', {
      es: 'hardware.md: en un TMC2208, MS1 y MS2 en bajo es 1/8.',
      en: 'hardware.md: on a TMC2208, MS1 and MS2 low is 1/8.'
    }),
    {
      id: `${drv}-vm`,
      from: { part: drv, pin: 'VM' },
      to: { part: 'psu12', pin: '+V' },
      signal: 'VM',
      subsystem: 'power',
      voltage: v12,
      source: 'docs',
      firmware: noFirmware,
      notes: { es: 'hardware.md: 12 V a los drivers.', en: 'hardware.md: 12 V to the motor drivers.' }
    },
    {
      id: `${drv}-gnd`,
      from: { part: drv, pin: 'GND' },
      to: { part: 'gnd', pin: 'GND' },
      signal: 'GND',
      subsystem: 'power',
      voltage: gnd,
      source: 'docs',
      firmware: noFirmware,
      notes: joinGrounds
    },
    {
      id: `${drv}-vio`,
      from: { part: drv, pin: 'VIO' },
      to: { part: 'buck', pin: 'OUT+' },
      signal: 'VIO',
      subsystem: 'power',
      voltage: v5,
      source: 'tbc',
      firmware: noFirmware,
      notes: {
        es: 'Alimentación lógica del driver. De dónde sale está por confirmar.',
        en: 'The driver’s logic supply. Where it comes from is to confirm.'
      }
    },
    coil('2B'),
    coil('2A'),
    coil('1A'),
    coil('1B')
  ]
}

function solenoidConns(
  mos: 'mosTransfer' | 'mosCap',
  sol: 'solTransfer' | 'solCap',
  pin: string,
  macro: string,
  fw: Localized
): Conn[] {
  return [
    {
      id: `${mos}-in`,
      from: { part: 'mega', pin },
      to: { part: mos, pin: 'IN' },
      signal: mos === 'mosTransfer' ? 'TRANSFER' : 'CAP',
      subsystem: 'motion',
      voltage: logic5,
      source: 'code',
      firmware: fw,
      notes: {
        es: 'HIGH = solenoide encendido. Qué hay entre el pin y el solenoide (hardware.md dice MOSFET) está por confirmar.',
        en: 'HIGH = solenoid on. What sits between the pin and the solenoid (hardware.md says a MOSFET) is to confirm.'
      },
      ref: `config.h · ${macro}`
    },
    {
      id: `${mos}-out`,
      from: { part: mos, pin: 'OUT' },
      to: { part: sol, pin: 'COIL' },
      signal: 'OUT',
      subsystem: 'motion',
      voltage: v12,
      source: 'docs',
      firmware: noFirmware,
      notes: {
        es: 'Dos cables. hardware.md: poner un diodo de rueda libre en paralelo con cada solenoide.',
        en: 'Two wires. hardware.md: put a flyback diode across each solenoid.'
      }
    },
    {
      id: `${mos}-v`,
      from: { part: mos, pin: 'V+' },
      to: { part: 'psu12', pin: '+V' },
      signal: '+12 V',
      subsystem: 'power',
      voltage: v12,
      source: 'docs',
      firmware: noFirmware,
      notes: { es: 'hardware.md: 12 V a los solenoides.', en: 'hardware.md: 12 V to the solenoids.' }
    },
    {
      id: `${mos}-gnd`,
      from: { part: mos, pin: 'GND' },
      to: { part: 'gnd', pin: 'GND' },
      signal: 'GND',
      subsystem: 'power',
      voltage: gnd,
      source: 'tbc',
      firmware: noFirmware,
      notes: joinGrounds
    }
  ]
}

function gndConn(part: string, pin: string, subsystem: Subsystem, source: Source, notes: Localized = joinGrounds): Conn {
  return {
    id: `${part}-gnd`,
    from: { part, pin },
    to: { part: 'gnd', pin: 'GND' },
    signal: 'GND',
    subsystem,
    voltage: gnd,
    source,
    firmware: noFirmware,
    notes
  }
}

function fiveVolt(part: string, pin: string, source: Source, notes: Localized): Conn {
  return {
    id: `${part}-5v`,
    from: { part, pin },
    to: { part: 'buck', pin: 'OUT+' },
    signal: '+5 V',
    subsystem: 'power',
    voltage: v5,
    source,
    firmware: noFirmware,
    notes
  }
}

const supplyTbc: Localized = {
  es: 'Tensión y origen de la alimentación por confirmar en el módulo.',
  en: 'Supply voltage and where it comes from, to confirm on the module.'
}

export const conns: Conn[] = [
  // ---- Motion ----
  ...driverConns('drvElev', 'motElev', ['D3', 'D2', 'D7', 'D6']),
  ...driverConns('drvDose', 'motDose', ['D5', 'D4', 'D9', 'D8']),
  ...solenoidConns('mosTransfer', 'solTransfer', 'D10', 'SOLENOID1_PIN', {
    es: 'Lo enciende la etapa de transferencia, 1,2 s por defecto. Con las protecciones activas se apaga solo a los 10 s.',
    en: 'The transfer stage turns it on, 1.2 s by default. With the protections on it turns itself off after 10 s.'
  }),
  ...solenoidConns('mosCap', 'solCap', 'D11', 'SOLENOID2_PIN', {
    es: 'Lo enciende la etapa de tapado, 2,5 s por defecto. Con las protecciones activas se apaga solo a los 10 s.',
    en: 'The capping stage turns it on, 2.5 s by default. With the protections on it turns itself off after 10 s.'
  }),
  {
    id: 'relay-in',
    from: { part: 'mega', pin: 'D12' },
    to: { part: 'relay', pin: 'IN' },
    signal: 'GRINDER',
    subsystem: 'motion',
    voltage: logic5,
    source: 'code',
    firmware: {
      es: 'HIGH = molinillo encendido, LOW al arrancar. Con las protecciones activas se apaga si el elevador no está arriba, y a los 30 s.',
      en: 'HIGH = grinder on, LOW at start-up. With the protections on it stops if the elevator is not at the top, and after 30 s.'
    },
    notes: {
      es: 'Hay módulos de relé que se activan con LOW: con uno así el molinillo arrancaría solo. Probar con el molinillo desenchufado.',
      en: 'Some relay modules turn on when their input is LOW: with one of those the grinder would start by itself. Test it with the grinder unplugged.'
    },
    ref: 'config.h · MOTOR3_RELAY_PIN'
  },
  fiveVolt('relay', 'VCC', 'tbc', supplyTbc),
  gndConn('relay', 'GND', 'power', 'tbc'),
  {
    id: 'mains-relay',
    from: { part: 'mains', pin: 'L' },
    to: { part: 'relay', pin: 'COM' },
    signal: 'L',
    subsystem: 'power',
    voltage: vMains,
    source: 'tbc',
    mains: true,
    firmware: noFirmware,
    notes: {
      es: 'Tensión de red. Que lo cablee o revise una persona calificada.',
      en: 'Mains voltage. Have it wired or checked by someone qualified.'
    }
  },
  {
    id: 'relay-grinder',
    from: { part: 'relay', pin: 'NO' },
    to: { part: 'grinder', pin: 'L' },
    signal: 'L',
    subsystem: 'motion',
    voltage: vMains,
    source: 'tbc',
    mains: true,
    firmware: { es: 'Conmutado por el relé (pin 12).', en: 'Switched by the relay (pin 12).' },
    notes: {
      es: 'Contacto normalmente abierto, para que el molinillo quede apagado sin alimentación. Por confirmar.',
      en: 'Normally open contact, so that the grinder stays off without power. To confirm.'
    }
  },
  {
    id: 'mains-grinder',
    from: { part: 'mains', pin: 'N' },
    to: { part: 'grinder', pin: 'N' },
    signal: 'N',
    subsystem: 'power',
    voltage: vMains,
    source: 'tbc',
    mains: true,
    firmware: noFirmware,
    notes: {
      es: 'Tensión de red. La tierra del molinillo está por confirmar.',
      en: 'Mains voltage. The grinder’s earth is to confirm.'
    }
  },

  // ---- Weighing ----
  {
    id: 'hx-dt',
    from: { part: 'mega', pin: 'A0' },
    to: { part: 'hx711', pin: 'DT' },
    signal: 'DOUT',
    subsystem: 'weighing',
    voltage: logic5,
    source: 'code',
    firmware: {
      es: 'Biblioteca HX711: el HX711 da 10 lecturas por segundo; el firmware promedia y avisa si deja de responder. La balanza se pone a cero al arrancar.',
      en: 'HX711 library: the HX711 gives 10 readings a second; the firmware averages them and warns if it stops answering. The scale is zeroed at start-up.'
    },
    notes: {
      es: 'Entrada del Arduino. Los ejemplos para Uno usan los pines 2 y 3: acá esos mueven el elevador.',
      en: 'An input to the Arduino. Examples for the Uno use pins 2 and 3: here those drive the elevator.'
    },
    ref: 'config.h · HX711_DOUT_PIN'
  },
  {
    id: 'hx-sck',
    from: { part: 'mega', pin: 'A1' },
    to: { part: 'hx711', pin: 'SCK' },
    signal: 'SCK',
    subsystem: 'weighing',
    voltage: logic5,
    source: 'code',
    firmware: { es: 'Reloj de lectura del HX711.', en: 'Clock for reading the HX711.' },
    ref: 'config.h · HX711_SCK_PIN'
  },
  fiveVolt('hx711', 'VCC', 'docs', { es: 'hardware.md: VCC a 5 V.', en: 'hardware.md: VCC to 5 V.' }),
  gndConn('hx711', 'GND', 'weighing', 'docs'),
  ...(
    [
      ['E+', 'red', { es: 'rojo', en: 'red' }],
      ['E-', 'black', { es: 'negro', en: 'black' }],
      ['A-', 'white', { es: 'blanco', en: 'white' }],
      ['A+', 'green', { es: 'verde', en: 'green' }]
    ] as [string, string, Localized][]
  ).map(
    ([pin, wire, colour]): Conn => ({
      id: `hx-${pin}`,
      from: { part: 'hx711', pin },
      to: { part: 'loadcell', pin: wire },
      signal: pin,
      subsystem: 'weighing',
      voltage: pin.startsWith('E')
        ? { es: 'Excitación de la celda', en: 'Load cell excitation' }
        : { es: 'Señal de milivoltios', en: 'Millivolt signal' },
      source: 'docs',
      firmware: noFirmware,
      notes: pin.startsWith('E')
        ? {
            es: `Cable ${colour.es} de la celda (suele ser así, según hardware.md).`,
            en: `The load cell’s ${colour.en} wire (usually, according to hardware.md).`
          }
        : {
            es: `Cable ${colour.es} de la celda (a menudo, según hardware.md). Si el peso baja al agregar una pastilla, invertir A+ y A−.`,
            en: `The load cell’s ${colour.en} wire (often, according to hardware.md). If the weight goes down when you add a pill, swap A+ and A−.`
          }
    })
  ),

  // ---- Sensing ----
  {
    id: 'vl-sda',
    from: { part: 'mega', pin: 'D20' },
    to: { part: 'vl53', pin: 'SDA' },
    signal: 'SDA',
    subsystem: 'sensing',
    voltage: { es: 'I²C', en: 'I²C' },
    source: 'code',
    firmware: {
      es: 'Adafruit_VL53L0X en modo continuo de alta velocidad; mediana de 3 lecturas. Elevador arriba: ≤ 100 mm; abajo: ≥ 300 mm.',
      en: 'Adafruit_VL53L0X in high-speed continuous mode; median of 3 readings. Elevator up: ≤ 100 mm; down: ≥ 300 mm.'
    },
    notes: { es: 'Los pines I²C los fija la placa (20 = SDA).', en: 'The board fixes the I²C pins (20 = SDA).' },
    ref: 'hardware.cpp · ProximitySensor'
  },
  {
    id: 'vl-scl',
    from: { part: 'mega', pin: 'D21' },
    to: { part: 'vl53', pin: 'SCL' },
    signal: 'SCL',
    subsystem: 'sensing',
    voltage: { es: 'I²C', en: 'I²C' },
    source: 'code',
    firmware: { es: 'Reloj del bus I²C.', en: 'The I²C bus clock.' },
    notes: { es: 'Los pines I²C los fija la placa (21 = SCL).', en: 'The board fixes the I²C pins (21 = SCL).' },
    ref: 'hardware.cpp · ProximitySensor'
  },
  fiveVolt('vl53', 'VIN', 'tbc', supplyTbc),
  gndConn('vl53', 'GND', 'sensing', 'tbc'),
  {
    id: 'jar',
    from: { part: 'sensJar', pin: 'OUT' },
    to: { part: 'mega', pin: 'D24' },
    signal: 'FRASCO',
    subsystem: 'sensing',
    voltage: logic5,
    source: 'tbc',
    firmware: {
      es: 'Configurado como entrada con pull-up, pero no se lee: el firmware usa el valor que manda la app.',
      en: 'Set up as an input with pull-up, but never read: the firmware uses the value the app sends.'
    },
    notes: { es: 'Reservado para el futuro. No hay sensor.', en: 'Reserved for the future. There is no sensor.' },
    ref: 'config.h · FRASCO_SENSOR_PIN'
  },
  {
    id: 'pills',
    from: { part: 'sensPills', pin: 'OUT' },
    to: { part: 'mega', pin: 'D25' },
    signal: 'PILLS',
    subsystem: 'sensing',
    voltage: logic5,
    source: 'tbc',
    firmware: {
      es: 'Configurado como entrada con pull-up, pero no se lee: el firmware usa el valor que manda la app.',
      en: 'Set up as an input with pull-up, but never read: the firmware uses the value the app sends.'
    },
    notes: { es: 'Reservado para el futuro. No hay sensor.', en: 'Reserved for the future. There is no sensor.' },
    ref: 'config.h · PILLS_LOADED_SENSOR_PIN'
  },

  // ---- Power and safety ----
  {
    id: 'estop',
    from: { part: 'btnStop', pin: '1' },
    to: { part: 'mega', pin: 'D23' },
    signal: 'E-STOP',
    subsystem: 'power',
    voltage: logic5,
    source: 'code',
    firmware: {
      es: 'Entrada con pull-up interno: pulsado = LOW. Detiene todo el hardware, pausa el lote y bloquea hasta Restablecer, que se rechaza mientras siga pulsado. Si está pulsado al arrancar, la máquina arranca bloqueada.',
      en: 'Input with the internal pull-up: pressed = LOW. Stops all hardware, pauses the batch and blocks until Restablecer, which is refused while it is still pressed. If pressed at start-up, the machine starts blocked.'
    },
    notes: {
      es: 'Hoy solo avisa al firmware. Ver en Hardware cómo cablearlo para que corte la potencia.',
      en: 'Today it only tells the firmware. See Hardware for how to wire it so that it cuts the power.'
    },
    ref: 'config.h · STOP_BUTTON_PIN'
  },
  gndConn('btnStop', '2', 'power', 'code', {
    es: 'El pin usa pull-up y se lee pulsado en LOW, así que el botón cierra a masa.',
    en: 'The pin uses a pull-up and reads LOW when pressed, so the button closes to ground.'
  }),
  {
    id: 'mains-psu-l',
    from: { part: 'mains', pin: 'L' },
    to: { part: 'psu12', pin: 'L' },
    signal: 'L',
    subsystem: 'power',
    voltage: vMains,
    source: 'docs',
    mains: true,
    firmware: noFirmware,
    notes: { es: 'Tensión de red.', en: 'Mains voltage.' }
  },
  {
    id: 'mains-psu-n',
    from: { part: 'mains', pin: 'N' },
    to: { part: 'psu12', pin: 'N' },
    signal: 'N',
    subsystem: 'power',
    voltage: vMains,
    source: 'docs',
    mains: true,
    firmware: noFirmware,
    notes: { es: 'Tensión de red.', en: 'Mains voltage.' }
  },
  {
    id: 'psu-buck',
    from: { part: 'psu12', pin: '+V' },
    to: { part: 'buck', pin: 'IN+' },
    signal: '+12 V',
    subsystem: 'power',
    voltage: v12,
    source: 'docs',
    firmware: noFirmware
  },
  {
    id: 'psu-buck-gnd',
    from: { part: 'psu12', pin: '-V' },
    to: { part: 'buck', pin: 'IN-' },
    signal: 'GND',
    subsystem: 'power',
    voltage: gnd,
    source: 'docs',
    firmware: noFirmware
  },
  {
    id: 'buck-mega',
    from: { part: 'buck', pin: 'OUT+' },
    to: { part: 'mega', pin: '5V' },
    signal: '+5 V',
    subsystem: 'power',
    voltage: v5,
    source: 'docs',
    firmware: noFirmware,
    notes: {
      es: 'hardware.md: 5 V regulados al pin 5V, no a VIN. Medir 5 V antes de conectar. El USB también trae 5 V: consultar cómo no unir las dos fuentes.',
      en: 'hardware.md: regulated 5 V to the 5V pin, not VIN. Measure 5 V before connecting. USB brings its own 5 V too: ask how to avoid joining the two supplies.'
    }
  },
  {
    id: 'mega-gnd',
    from: { part: 'mega', pin: 'GND' },
    to: { part: 'buck', pin: 'OUT-' },
    signal: 'GND',
    subsystem: 'power',
    voltage: gnd,
    source: 'docs',
    firmware: noFirmware,
    notes: joinGrounds
  },

  // ---- User interface ----
  {
    id: 'start',
    from: { part: 'btnStart', pin: '1' },
    to: { part: 'mega', pin: 'D22' },
    signal: 'START',
    subsystem: 'ui',
    voltage: logic5,
    source: 'code',
    firmware: {
      es: 'Entrada con pull-up: pulsado = LOW. Solo se informa a la app (START:BUTTON_PRESSED); no inicia un lote.',
      en: 'Input with pull-up: pressed = LOW. It is only reported to the app (START:BUTTON_PRESSED); it does not start a batch.'
    },
    ref: 'config.h · START_BUTTON_PIN'
  },
  gndConn('btnStart', '2', 'ui', 'code', {
    es: 'El pin usa pull-up y se lee pulsado en LOW, así que el botón cierra a masa.',
    en: 'The pin uses a pull-up and reads LOW when pressed, so the button closes to ground.'
  }),
  ...(
    [
      ['D30', 'DC', 'DC', 'OLED_DC_PIN', { es: 'Elige entre datos y comandos.', en: 'Selects data or command.' }],
      ['D31', 'CS', 'CS', 'OLED_CS_PIN', { es: 'Selección del chip en el bus SPI.', en: 'Chip select on the SPI bus.' }],
      ['D32', 'RES', 'RESET', 'OLED_RESET_PIN', { es: 'Reinicia la pantalla al arrancar.', en: 'Resets the display at start-up.' }],
      ['D51', 'D1', 'MOSI', 'SPI', { es: 'Datos SPI por hardware (fijo en la placa). En el módulo puede decir D1 o SDA.', en: 'Hardware SPI data (fixed by the board). The module may label it D1 or SDA.' }],
      ['D52', 'D0', 'SCK', 'SPI', { es: 'Reloj SPI por hardware (fijo en la placa). En el módulo puede decir D0 o SCL.', en: 'Hardware SPI clock (fixed by the board). The module may label it D0 or SCL.' }]
    ] as [string, string, string, string, Localized][]
  ).map(
    ([pin, oledPin, signal, macro, fw]): Conn => ({
      id: `oled-${oledPin}`,
      from: { part: 'mega', pin },
      to: { part: 'oled', pin: oledPin },
      signal,
      subsystem: 'ui',
      voltage: logic5,
      source: 'code',
      firmware: {
        es: `${fw.es} Adafruit SSD1306 por SPI: muestra el estado, el lote y el peso.`,
        en: `${fw.en} Adafruit SSD1306 over SPI: shows the state, the batch and the weight.`
      },
      ref: macro === 'SPI' ? 'config.h · comentario OLED / OLED comment' : `config.h · ${macro}`
    })
  ),
  fiveVolt('oled', 'VCC', 'tbc', supplyTbc),
  gndConn('oled', 'GND', 'ui', 'tbc'),
  {
    id: 'led-din',
    from: { part: 'mega', pin: 'D40' },
    to: { part: 'leds', pin: 'DIN' },
    signal: 'DATA',
    subsystem: 'ui',
    voltage: logic5,
    source: 'code',
    firmware: {
      es: 'FastLED, WS2812B, orden GRB, 30 LED. Brillo 128 de 255 por defecto.',
      en: 'FastLED, WS2812B, GRB order, 30 LEDs. Brightness 128 of 255 by default.'
    },
    notes: {
      es: 'config.h: resistencia de 330 Ω en serie con la línea de datos.',
      en: 'config.h: a 330 Ω resistor in series with the data line.'
    },
    ref: 'config.h · LED_STRIP_PIN'
  },
  {
    id: 'leds-5v',
    from: { part: 'leds', pin: '+5V' },
    to: { part: 'buck', pin: 'OUT+' },
    signal: '+5 V',
    subsystem: 'power',
    voltage: v5,
    source: 'code',
    firmware: noFirmware,
    notes: {
      es: 'config.h: fuente externa de 5 V y 2 A o más, con un capacitor de 1000 µF. hardware.md la saca del LM2596: dimensionarlo para la tira o usar otra fuente.',
      en: 'config.h: an external 5 V supply of 2 A or more, with a 1000 µF capacitor. hardware.md feeds it from the LM2596: size it for the strip or use another supply.'
    },
    ref: 'config.h · LED strip comment'
  },
  gndConn('leds', 'GND', 'ui', 'code', {
    es: 'config.h: unir la masa del Arduino con la de la fuente.',
    en: 'config.h: connect the Arduino’s ground to the supply’s ground.'
  }),
  {
    id: 'usb',
    from: { part: 'mega', pin: 'USB' },
    to: { part: 'pc', pin: 'USB' },
    signal: 'USB',
    subsystem: 'ui',
    voltage: { es: 'USB, 5 V', en: 'USB, 5 V' },
    source: 'code',
    firmware: {
      es: 'Puerto serie a 115200 baudios: comandos de la app y mensajes del firmware.',
      en: 'Serial port at 115200 baud: commands from the app and messages from the firmware.'
    },
    ref: 'main.cpp · Serial.begin(115200)'
  }
]

// ---------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------

export const partById = Object.fromEntries(parts.map((p) => [p.id, p])) as Record<string, Part>
export const connById = Object.fromEntries(conns.map((c) => [c.id, c])) as Record<string, Conn>

/** How the Arduino's silkscreen names a pin */
export function megaPinLabel(pin: string): string {
  const special: Record<string, string> = {
    D20: '20 SDA',
    D21: '21 SCL',
    D51: '51 MOSI',
    D52: '52 SCK',
    USB: 'USB'
  }
  if (special[pin]) return special[pin]
  return pin.startsWith('D') ? pin.slice(1) : pin
}

export function pinLabel(end: End): string {
  return end.part === 'mega' ? megaPinLabel(end.pin) : end.pin
}

export function connsOf(partId: string): Conn[] {
  return conns.filter((c) => c.from.part === partId || c.to.part === partId)
}

/** Parts drawn together in a zoomed view: the part, what it drives, and its supply */
export const groups: Record<string, string[]> = {
  elevator: ['drvElev', 'motElev'],
  dosing: ['drvDose', 'motDose'],
  solenoids: ['mosTransfer', 'solTransfer', 'mosCap', 'solCap'],
  grinder: ['relay', 'grinder', 'mains'],
  weighing: ['hx711', 'loadcell'],
  distance: ['vl53'],
  buttons: ['btnStart', 'btnStop'],
  sensors: ['sensJar', 'sensPills'],
  oled: ['oled'],
  leds: ['leds'],
  usb: ['pc'],
  power: ['psu12', 'buck', 'mains']
}

