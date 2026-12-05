import { SerialAPI } from '@renderer/types'
import { ControllerSettings, Faults, VirtualController } from './VirtualController'

export const SIMULATOR_PORT = 'Simulador Lotech'

const SETTINGS_KEY = 'lotech-simulator-eeprom'
const TICK_MS = 50
// Background tabs get throttled timers. Catch up, but never by more than this.
const MAX_CATCH_UP_MS = 2000

type DataListener = Parameters<SerialAPI['onData']>[0]

function loadSettings(): Partial<ControllerSettings> {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}')
  } catch {
    return {}
  }
}

/** `window.serial` for the browser, backed by a simulated board. */
export class BrowserSerial implements SerialAPI {
  private readonly listeners = new Set<DataListener>()
  private readonly controller: VirtualController
  private timer: ReturnType<typeof setInterval> | null = null
  private lastTick = 0
  private speed = 1

  constructor() {
    this.controller = new VirtualController({
      onLine: (line) => this.dispatch(line),
      settings: loadSettings(),
      onSettingsSaved: (settings) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)),
    })
  }

  setSpeed(speed: number): void {
    this.speed = speed
  }

  setFault(fault: keyof Faults, active: boolean): void {
    this.controller.setFault(fault, active)
  }

  list: SerialAPI['list'] = async () => [{ path: SIMULATOR_PORT }]

  open: SerialAPI['open'] = async () => {
    if (this.timer) return true
    this.lastTick = performance.now()
    this.timer = setInterval(() => this.tick(), TICK_MS)
    // Give the app a moment to mark itself connected, as a real port would.
    setTimeout(() => this.timer && this.controller.announce(), 100)
    return true
  }

  write: SerialAPI['write'] = async ({ data }) => {
    if (!this.timer) throw new Error('El puerto no está abierto')
    this.controller.receive(typeof data === 'string' ? data : new TextDecoder().decode(data))
    return true
  }

  close: SerialAPI['close'] = async () => {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    return true
  }

  onData: SerialAPI['onData'] = (listener) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  // A simulated port has no transport errors.
  onError: SerialAPI['onError'] = () => () => {}

  private tick(): void {
    const now = performance.now()
    const elapsed = Math.min(now - this.lastTick, MAX_CATCH_UP_MS)
    this.lastTick = now
    this.controller.advance(elapsed * this.speed)
  }

  private dispatch(line: string): void {
    if (!this.timer) return
    // The progress ring runs on wall-clock time, so scale the announced duration.
    const progress = /^(PROGRESS:[^,]+),(\d+)$/.exec(line)
    const scaled = progress
      ? `${progress[1]},${Math.round(Number(progress[2]) / this.speed)}`
      : line
    for (const listener of this.listeners) listener({ path: SIMULATOR_PORT, line: scaled })
  }
}
