// Where each pin sits on each drawing, and where each part sits on the overview.
// Boards are drawn roughly to scale at 5 px per millimetre, with headers at the real 2.54 mm
// (12.7 px) pitch, so wires from neighbouring pins line up. Symbols (motors, solenoids…) are
// not to scale.

import type { Conn, PartKind } from './wiring'
import { connById, conns, partById } from './wiring'

export type Side = 't' | 'b' | 'l' | 'r'
export interface PinGeo {
  x: number
  y: number
  side: Side
  label?: string
}
export interface Shape {
  w: number
  h: number
  pins: Record<string, PinGeo>
}

export const MM = 5
export const PITCH = 2.54 * MM

// ---------------------------------------------------------------- Arduino Mega 2560 --
// Board 101.6 × 53.3 mm, USB-B and the barrel jack on the left, as on the silkscreen.

export interface MegaPin extends PinGeo {
  id: string
  label: string
  header: 'top' | 'bottom' | 'right'
}

function megaPins(): MegaPin[] {
  const pins: MegaPin[] = []
  const topY = 2.54 * MM
  const bottomY = 50.8 * MM
  const top = (startMm: number, ids: [string, string][]) =>
    ids.forEach(([id, label], i) =>
      pins.push({ id, label, x: (startMm + i * 2.54) * MM, y: topY, side: 't', header: 'top' })
    )
  const bottom = (startMm: number, ids: [string, string][]) =>
    ids.forEach(([id, label], i) =>
      pins.push({ id, label, x: (startMm + i * 2.54) * MM, y: bottomY, side: 'b', header: 'bottom' })
    )
  top(18.8, [
    ['SCL_T', 'SCL'],
    ['SDA_T', 'SDA'],
    ['AREF', 'AREF'],
    ['GND_T', 'GND'],
    ['D13', '13'],
    ['D12', '12'],
    ['D11', '11'],
    ['D10', '10'],
    ['D9', '9'],
    ['D8', '8']
  ])
  top(
    45.72,
    [7, 6, 5, 4, 3, 2, 1, 0].map((n) => [`D${n}`, n === 1 ? 'TX0' : n === 0 ? 'RX0' : `${n}`] as [string, string])
  )
  top(
    67.56,
    [14, 15, 16, 17, 18, 19, 20, 21].map(
      (n) => [`D${n}`, n === 20 ? 'SDA' : n === 21 ? 'SCL' : `${n}`] as [string, string]
    )
  )
  bottom(27.94, [
    ['NC', ''],
    ['IOREF', 'IOREF'],
    ['RESET', 'RESET'],
    ['3V3', '3.3V'],
    ['5V', '5V'],
    ['GND', 'GND'],
    ['GND_B2', 'GND'],
    ['VIN', 'VIN']
  ])
  bottom(
    50.8,
    Array.from({ length: 8 }, (_, i) => [`A${i}`, `A${i}`] as [string, string])
  )
  bottom(
    73.66,
    Array.from({ length: 8 }, (_, i) => [`A${i + 8}`, `A${i + 8}`] as [string, string])
  )
  // The double header at the right end: 5V, 22/23 … 52/53, GND. Even pins on the inner column.
  const inner = 93.98 * MM
  const outer = 96.52 * MM
  for (let r = 0; r < 18; r++) {
    const y = (3.81 + r * 2.54) * MM
    if (r === 0 || r === 17) {
      const name = r === 0 ? '5V' : 'GND'
      pins.push({ id: `${name}_R1`, label: name, x: inner, y, side: 'r', header: 'right' })
      pins.push({ id: `${name}_R2`, label: name, x: outer, y, side: 'r', header: 'right' })
    } else {
      const even = 22 + (r - 1) * 2
      pins.push({ id: `D${even}`, label: `${even}`, x: inner, y, side: 'r', header: 'right' })
      pins.push({ id: `D${even + 1}`, label: `${even + 1}`, x: outer, y, side: 'r', header: 'right' })
    }
  }
  return pins
}

export const megaPinList = megaPins()
const megaPinMap: Record<string, PinGeo> = Object.fromEntries(megaPinList.map((p) => [p.id, p]))
megaPinMap.USB = { x: -6.2 * MM, y: 15.4 * MM, side: 'l' }

const row = (n: number, start: number, y: number, side: Side, names: (string | null)[]) =>
  Object.fromEntries(
    names
      .map((name, i) => (name ? [name, { x: start + i * PITCH, y, side }] : null))
      .filter((e): e is [string, PinGeo] => e !== null)
  )

// Pololu-format stepper driver, drawn lying down: the logic column along the bottom, the
// motor and supply column along the top. Pin names as on a TMC2208 SilentStepStick; the
// three middle logic pins are left unlabelled because they differ between boards.
const driver: Shape = {
  w: 102,
  h: 76,
  pins: {
    ...row(8, 6.55, 6.35, 't', ['VM', 'GND', '2B', '2A', '1A', '1B', 'VIO', 'GND2']),
    ...row(8, 6.55, 69.65, 'b', ['EN', 'MS1', 'MS2', null, null, null, 'STEP', 'DIR'])
  }
}

export const shapes: Record<PartKind, Shape> = {
  mega: { w: 101.6 * MM, h: 53.3 * MM, pins: megaPinMap },
  driver,
  stepper: { w: 80, h: 80, pins: row(4, 40 - 1.5 * PITCH, 80, 'b', ['2B', '2A', '1A', '1B']) },
  mosfet: {
    w: 80,
    h: 56,
    pins: {
      GND: { x: 22, y: 56, side: 'b' },
      IN: { x: 58, y: 56, side: 'b' },
      OUT: { x: 28, y: 0, side: 't' },
      'V+': { x: 62, y: 0, side: 't' }
    }
  },
  solenoid: { w: 64, h: 70, pins: { COIL: { x: 32, y: 70, side: 'b' } } },
  relay: {
    w: 170,
    h: 95,
    pins: {
      COM: { x: 15, y: 0, side: 't' },
      NO: { x: 30, y: 0, side: 't' },
      NC: { x: 45, y: 0, side: 't' },
      VCC: { x: 120, y: 95, side: 'b' },
      GND: { x: 120 + PITCH, y: 95, side: 'b' },
      IN: { x: 120 + 2 * PITCH, y: 95, side: 'b' }
    }
  },
  grinder: {
    w: 110,
    h: 110,
    pins: { N: { x: 0, y: 60, side: 'l' }, L: { x: 30, y: 110, side: 'b' } }
  },
  mains: {
    w: 100,
    h: 60,
    pins: {
      N: { x: 35, y: 0, side: 't' },
      L: { x: 75, y: 0, side: 't' },
      N2: { x: 35, y: 60, side: 'b' },
      L2: { x: 75, y: 60, side: 'b' }
    }
  },
  hx711: {
    w: 105,
    h: 150,
    pins: {
      ...row(4, 52.5 - 1.5 * PITCH, 7, 't', ['GND', 'DT', 'SCK', 'VCC']),
      ...row(6, 52.5 - 2.5 * PITCH, 143, 'b', ['E+', 'E-', 'A-', 'A+', 'B-', 'B+'])
    }
  },
  loadcell: {
    w: 220,
    h: 56,
    pins: row(4, 52.5 - 2.5 * PITCH, 0, 't', ['red', 'black', 'white', 'green'])
  },
  vl53: {
    w: 90,
    h: 66,
    pins: row(6, 45 - 2.5 * PITCH, 59.65, 'b', ['XSHUT', 'GPIO1', 'SDA', 'SCL', 'GND', 'VIN'])
  },
  button: {
    w: 70,
    h: 70,
    pins: { '1': { x: 35, y: 70, side: 'b' }, '2': { x: 56, y: 70, side: 'b' } }
  },
  sensor: { w: 122, h: 30, pins: { OUT: { x: 0, y: 15, side: 'l' } } },
  oled: {
    w: 135,
    h: 140,
    pins: row(7, 67.5 - 3 * PITCH, 7, 't', ['GND', 'VCC', 'D0', 'D1', 'RES', 'DC', 'CS'])
  },
  ledstrip: {
    w: 150,
    h: 40,
    pins: {
      DIN: { x: 0, y: 20, side: 'l' },
      '+5V': { x: 136, y: 0, side: 't' },
      GND: { x: 136, y: 40, side: 'b' }
    }
  },
  pc: { w: 120, h: 80, pins: { USB: { x: 120, y: 40, side: 'r' } } },
  psu: {
    w: 160,
    h: 90,
    pins: {
      N: { x: 35, y: 0, side: 't' },
      L: { x: 75, y: 0, side: 't' },
      '+V': { x: 160, y: 30, side: 'r' },
      '-V': { x: 160, y: 60, side: 'r' }
    }
  },
  buck: {
    w: 110,
    h: 60,
    pins: {
      'IN+': { x: 0, y: 15, side: 'l' },
      'IN-': { x: 0, y: 45, side: 'l' },
      'OUT+': { x: 110, y: 15, side: 'r' },
      'OUT-': { x: 110, y: 45, side: 'r' }
    }
  },
  net: { w: 0, h: 0, pins: {} }
}

// ------------------------------------------------------------------------ Overview --

export const placement: Record<string, { x: number; y: number }> = {
  mega: { x: 440, y: 470 },
  drvDose: { x: 611.25, y: 330 },
  drvElev: { x: 740, y: 330 },
  motDose: { x: 622.25, y: 190 },
  motElev: { x: 751, y: 190 },
  mosCap: { x: 400, y: 340 },
  solCap: { x: 396, y: 220 },
  mosTransfer: { x: 505, y: 340 },
  solTransfer: { x: 501, y: 220 },
  relay: { x: 220, y: 330 },
  grinder: { x: 220, y: 160 },
  mains: { x: 100, y: 580 },
  psu12: { x: 100, y: 800 },
  buck: { x: 300, y: 815 },
  pc: { x: 270, y: 507 },
  hx711: { x: 647.85, y: 770 },
  loadcell: { x: 647.85, y: 950 },
  vl53: { x: 880, y: 330 },
  btnStop: { x: 1005, y: 380 },
  btnStart: { x: 1115, y: 380 },
  sensPills: { x: 1218, y: 425 },
  sensJar: { x: 1218, y: 463 },
  leds: { x: 990, y: 602.4 },
  oled: { x: 1119.8, y: 740 }
}

/** The box that holds mains voltage, as a polygon */
export const mainsZone: [number, number][] = [
  [15, 108],
  [352, 108],
  [352, 300],
  [282, 300],
  [282, 352],
  [212, 352],
  [212, 965],
  [15, 965]
]

export const overviewBox = { x: 0, y: 96, w: 1352, h: 924 }

type Step = ['x' | 'y', number | 'end'] | ['dy' | 'dx', number]
interface RouteSpec {
  /** Start from this end; by default the Arduino's end, if it has one */
  start?: 'from' | 'to'
  /** Use another pin of the same part for the drawing, e.g. the second terminal of a block */
  startPin?: string
  endPin?: string
  via?: Step[]
}

const jog = PITCH / 2
export const routes: Record<string, RouteSpec> = {
  // Motion
  'drvElev-step': { via: [['y', 446], ['x', 'end']] },
  'drvElev-dir': { via: [['y', 458], ['x', 'end']] },
  'drvDose-step': {},
  'drvDose-dir': {},
  ...Object.fromEntries(
    ['drvElev', 'drvDose'].flatMap((d) => ['1A', '1B', '2A', '2B'].map((p) => [`${d}-${p}`, {}]))
  ),
  'mosCap-in': { via: [['y', 446], ['x', 'end']] },
  'mosTransfer-in': { via: [['y', 434], ['x', 'end']] },
  'mosCap-out': {},
  'mosTransfer-out': {},
  'relay-in': { via: [['y', 458], ['x', 'end']] },
  'mains-relay': { start: 'from', via: [['y', 315], ['x', 'end']] },
  'relay-grinder': { start: 'from' },
  'mains-grinder': { start: 'from', via: [['y', 'end']] },
  // Power
  'mains-psu-l': { start: 'from', startPin: 'L2' },
  'mains-psu-n': { start: 'from', startPin: 'N2' },
  'psu-buck': { start: 'from' },
  'psu-buck-gnd': { start: 'from' },
  'buck-mega': { via: [['y', 748], ['x', 600], ['y', 'end']] },
  'mega-gnd': { via: [['y', 762], ['x', 615], ['y', 'end']] },
  // Weighing
  'hx-dt': {},
  'hx-sck': {},
  'hx-E+': { start: 'from' },
  'hx-E-': { start: 'from' },
  'hx-A-': { start: 'from' },
  'hx-A+': { start: 'from' },
  // Sensing
  'vl-sda': { via: [['y', 446], ['x', 'end']] },
  'vl-scl': { via: [['y', 458], ['x', 'end']] },
  pills: { via: [['x', 1198], ['y', 'end']] },
  jar: { via: [['dy', jog], ['x', 1208], ['y', 'end']] },
  // Buttons
  estop: { via: [['x', 'end']] },
  start: { via: [['dy', jog], ['x', 'end']] },
  // Display and LEDs
  'oled-CS': { via: [['x', 'end']] },
  'oled-DC': { via: [['dy', jog], ['x', 'end']] },
  'oled-RES': { via: [['dy', jog], ['x', 'end']] },
  'oled-D1': { via: [['x', 'end']] },
  'oled-D0': { via: [['dy', jog], ['x', 'end']] },
  'led-din': { via: [['dy', jog]] },
  usb: {}
}

/** Small parts drawn on a wire */
export const inline: { conn: string; x: number; y: number; kind: 'resistor'; label: string }[] = [
  { conn: 'led-din', x: 966, y: 622.4, kind: 'resistor', label: '330 Ω' }
]

export interface Pt {
  x: number
  y: number
}

export function pinPos(partId: string, pin: string, at = placement): Pt | null {
  const part = partById[partId]
  const pos = at[partId]
  if (!part || !pos) return null
  const g = shapes[part.kind].pins[pin]
  if (!g) return null
  return { x: pos.x + g.x, y: pos.y + g.y }
}

export function pinSide(partId: string, pin: string): Side {
  const part = partById[partId]
  return shapes[part.kind].pins[pin]?.side ?? 't'
}

/** The orthogonal path of a wire on the overview, or null if it is not drawn as a wire */
export function routeOf(c: Conn): Pt[] | null {
  const spec = routes[c.id]
  if (!spec) return null
  const megaFirst = c.to.part === 'mega' ? 'to' : 'from'
  const startEnd = spec.start ?? megaFirst
  const a = startEnd === 'from' ? c.from : c.to
  const b = startEnd === 'from' ? c.to : c.from
  const p0 = pinPos(a.part, spec.startPin ?? a.pin)
  const p1 = pinPos(b.part, spec.endPin ?? b.pin)
  if (!p0 || !p1) return null
  const pts: Pt[] = [p0]
  let cur = { ...p0 }
  for (const [axis, v] of spec.via ?? []) {
    if (axis === 'dy') cur = { x: cur.x, y: cur.y + v }
    else if (axis === 'dx') cur = { x: cur.x + v, y: cur.y }
    else if (axis === 'x') cur = { x: v === 'end' ? p1.x : v, y: cur.y }
    else cur = { x: cur.x, y: v === 'end' ? p1.y : v }
    pts.push(cur)
  }
  pts.push(p1)
  return pts
}

export const pathD = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ')

/** The point halfway along the longest segment, to hang a label on */
export function labelPoint(pts: Pt[]): Pt & { horizontal: boolean } {
  let best = 0
  let at = { x: pts[0].x, y: pts[0].y, horizontal: true }
  for (let i = 1; i < pts.length; i++) {
    const len = Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].y - pts[i - 1].y)
    if (len > best) {
      best = len
      at = {
        x: (pts[i].x + pts[i - 1].x) / 2,
        y: (pts[i].y + pts[i - 1].y) / 2,
        horizontal: pts[i].y === pts[i - 1].y
      }
    }
  }
  return at
}

export type FlagKind = 'gnd' | '12v' | '5v'
export interface Flag {
  conn: Conn
  part: string
  pin: string
  kind: FlagKind
}

/** Supply connections drawn as a power flag at the part's pin instead of a wire */
export function flagOf(c: Conn): Flag | null {
  if (routes[c.id] || c.reserved) return null
  const other = (end: 'from' | 'to') => (end === 'from' ? c.to : c.from)
  for (const end of ['from', 'to'] as const) {
    const me = c[end]
    const o = other(end)
    if (!placement[me.part] || me.part === 'mega') continue
    if (o.part === 'gnd') return { conn: c, part: me.part, pin: me.pin, kind: 'gnd' }
    if (o.part === 'psu12' && o.pin === '+V') return { conn: c, part: me.part, pin: me.pin, kind: '12v' }
    if (o.part === 'buck' && o.pin === 'OUT+') return { conn: c, part: me.part, pin: me.pin, kind: '5v' }
  }
  return null
}

export const wiredConns = conns.filter((c) => routes[c.id])
export const flagList = conns.map(flagOf).filter((f): f is Flag => f !== null)
export const stubList = conns.filter((c) => c.reserved)

// Sanity check during development: every route must be orthogonal.
if (import.meta.env?.DEV) {
  for (const c of wiredConns) {
    const pts = routeOf(c)
    if (!pts) console.warn('[wiring] no route for', c.id)
    else
      for (let i = 1; i < pts.length; i++)
        if (Math.abs(pts[i].x - pts[i - 1].x) > 0.01 && Math.abs(pts[i].y - pts[i - 1].y) > 0.01)
          console.warn('[wiring] diagonal segment in', c.id, pts[i - 1], pts[i])
  }
  void connById
}
