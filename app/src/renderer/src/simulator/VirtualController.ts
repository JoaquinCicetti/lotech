/**
 * In-memory stand-in for the Arduino firmware in `controller/src`.
 *
 * It speaks the same line protocol: commands go in through `receive()`, and the
 * lines the board would print come out through `onLine`. It has no timers of its
 * own. The owner moves time forward with `advance()`, so tests run instantly and
 * the browser can run it faster than real time.
 */

export type ControllerState =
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

/** Everything the firmware keeps in EEPROM. */
export interface ControllerSettings {
  settle: number
  weight: number
  transfer: number
  grind: number
  cap: number
  elevUp: number
  elevDown: number
  transferMax: number
  capMax: number
  grinderMax: number
  wheelDivisions: number
  lotSize: number
  dosingSpeed: number
  elevatorSpeed: number
  proxDown: number
  proxUp: number
  calibration: number
  deadband: number
}

/** Conditions a visitor can impose on the machine from outside. */
export interface Faults {
  elevatorJammed: boolean
  loadCellUnplugged: boolean
  emergencyButton: boolean
}

export interface VirtualControllerOptions {
  onLine: (line: string) => void
  settings?: Partial<ControllerSettings>
  onSettingsSaved?: (settings: ControllerSettings) => void
  random?: () => number
}

// Defaults from controller/src/config.h.
export const DEFAULT_CONTROLLER_SETTINGS: ControllerSettings = {
  settle: 1500,
  weight: 2000,
  transfer: 1200,
  grind: 5000,
  cap: 2500,
  elevUp: 4000,
  elevDown: 4000,
  transferMax: 10000,
  capMax: 10000,
  grinderMax: 30000,
  // Twice the number of slots, so this is a 21-slot wheel.
  wheelDivisions: 42,
  lotSize: 10,
  dosingSpeed: 800,
  elevatorSpeed: 800,
  proxDown: 300,
  proxUp: 100,
  // The value that makes the simulated load cell read true grams.
  calibration: 2280,
  deadband: 0.05,
}

const STEP_MS = 10
const STEPS_PER_REVOLUTION = 1600
const ELEVATOR_MIN_SPEED = 100
const ELEVATOR_MAX_SPEED = 2000
const HEARTBEAT_INTERVAL = 5000
const PROX_HYSTERESIS = 20
const LED_COUNT = 30
const WHEEL_DIVISIONS_MAX = 128
const LOT_SIZE_MAX = 200

/** Commands that move or power something. Refused until RESET clears an emergency. */
const ENERGIZES_HARDWARE =
  /^(DOSING_FWD|DOSING_BWD|DISPENSE_ONE|ELEVATOR_UP|ELEVATOR_DOWN|HOME|GRINDER_ON|RELAY_TEST|TRANSFER_OPEN|CAP_PUSH|RESUME|DOSING_STEPS:.*)$/

// Physical model. The elevator crosses its default 200 mm in about 2.5 s.
const MM_PER_STEP = 0.1
const TRAVEL_TOP_MM = 40
const TRAVEL_BOTTOM_MM = 420
const COUNTS_PER_GRAM = 2280
const WEIGHT_STABLE_MS = 600

const DELAY_KEYS = ['settle', 'weight', 'transfer', 'grind', 'cap', 'elevUp', 'elevDown'] as const

export class VirtualController {
  readonly settings: ControllerSettings
  readonly faults: Faults = {
    elevatorJammed: false,
    loadCellUnplugged: false,
    emergencyButton: false,
  }

  private readonly emit: (line: string) => void
  private readonly onSettingsSaved?: (settings: ControllerSettings) => void
  private readonly random: () => number

  private now = 0
  private remainder = 0

  private state: ControllerState = 'INICIO'
  private stateStart = 0
  private entryPending = false
  private pills = 0
  private paused = false
  /** Steps of the dose still to turn when paused, or -1 if it had not started */
  private pausedDoseSteps = -1
  private startRequested = false
  private errorMessage: string | null = null

  private auto = false
  private restrictions = true
  private emergencyActive = false

  private distance: number
  private direction: 'up' | 'down' | null = null
  private moveStart = 0
  private atTop = false
  private atBottom = true

  private dosingStepsLeft = 0
  private dosingContinuous: 'FWD' | 'BWD' | null = null
  private dosingReported = false
  private dosingReportedAt = -Infinity

  private grinderSince: number | null = null
  private transferSince: number | null = null
  private capSince: number | null = null

  private pillOnScale = 0
  private tareOffset = 0
  private weight = 0

  private lastHeartbeat = 0
  private lastWeightReport = 0
  private lastProxRead = 0
  private reportedDistance = -Infinity
  private reportedPosition = ''
  private loadCellWarned = false

  constructor(options: VirtualControllerOptions) {
    this.emit = options.onLine
    this.onSettingsSaved = options.onSettingsSaved
    this.random = options.random ?? Math.random
    this.settings = { ...DEFAULT_CONTROLLER_SETTINGS, ...options.settings }
    this.distance = this.settings.proxDown + 5
  }

  get currentState(): ControllerState {
    return this.state
  }

  /**
   * Announces the board to an app that has just connected. It leaves out the firmware's
   * name, which the app takes as a restart: this board keeps its batch.
   */
  announce(): void {
    this.emit(`MODE:${this.auto ? 'AUTO' : 'MANUAL'}`)
    this.emit(`RESTRICTIONS:${this.restrictions ? 'ENABLED' : 'DISABLED'}`)
    this.heartbeat()
    this.reportedPosition = '' // force a fresh position report
  }

  /** Move simulated time forward by `ms`. */
  advance(ms: number): void {
    this.remainder += ms
    while (this.remainder >= STEP_MS) {
      this.remainder -= STEP_MS
      this.now += STEP_MS
      this.loop()
    }
  }

  setFault(fault: keyof Faults, active: boolean): void {
    if (this.faults[fault] === active) return
    this.faults[fault] = active
    if (fault === 'loadCellUnplugged') this.loadCellWarned = false
    if (fault !== 'emergencyButton') return

    if (active) {
      this.emit('EMERGENCY:BUTTON_PRESSED')
      this.emergencyActive = true
      this.stopHardware()
      if (this.auto) this.pause()
      this.emit('EMERGENCY:ACTIVATED')
    } else {
      // Releasing the button does not unblock the machine. Only RESET does.
      this.emit('EMERGENCY:BUTTON_RELEASED')
      this.emit('EMERGENCY:DEACTIVATED')
    }
  }

  // ---------------------------------------------------------------- commands

  receive(data: string): void {
    for (const line of data.split(/[\r\n]+/)) {
      const command = line.replace(/[^\x20-\x7e]/g, '').trim()
      if (command) this.process(command)
    }
  }

  private process(command: string): void {
    if (this.emergencyActive && ENERGIZES_HARDWARE.test(command)) {
      return this.emit('ERROR:EMERGENCY_ACTIVE_CANNOT_MOVE')
    }

    const colon = command.indexOf(':')
    if (command.startsWith('SET_') && colon > 0) {
      if (this.applySetting(command.slice(0, colon), command.slice(colon + 1))) return
    }

    const s = this.settings
    switch (command) {
      case 'STATUS':
        return this.emit(
          `STATUS:MODE:${this.auto ? 'AUTO' : 'MANUAL'},STATE:${this.state},PILLS:${this.pills}` +
            `,PAUSED:${Number(this.paused)},EMERGENCY:${Number(this.emergencyActive)}`
        )
      case 'GET:DELAYS':
        return this.emit(`DELAYS:${DELAY_KEYS.map((key) => `${key}:${s[key]}`).join(',')}`)
      case 'GET:DOSING':
        return this.emit(
          `DOSING:divisions:${s.wheelDivisions},lot_size:${s.lotSize},motor_speed:${s.dosingSpeed}`
        )
      case 'GET:ELEVATOR':
        return this.emit(
          `ELEVATOR:speed:${s.elevatorSpeed},min_speed:${ELEVATOR_MIN_SPEED},max_speed:${ELEVATOR_MAX_SPEED}`
        )
      case 'GET:TIMEOUTS':
        return this.emit(
          `TIMEOUTS:transfer_max:${s.transferMax},cap_max:${s.capMax},grinder_max:${s.grinderMax}`
        )
      case 'RESET:SETTINGS':
        Object.assign(s, DEFAULT_CONTROLLER_SETTINGS)
        this.saveSettings()
        return this.emit('SETTINGS:RESET_TO_DEFAULTS')

      case 'MODE:MANUAL':
        // A batch in progress stays paused until RESUME
        if (this.auto) this.pause()
        this.startRequested = false
        this.auto = false
        this.stopHardware()
        return this.emit('MODE:MANUAL')
      case 'MODE:AUTO':
        if (!this.auto) this.stopHardware()
        this.auto = true
        this.restrictions = true
        this.emit('MODE:AUTO')
        return this.emit('RESTRICTIONS:ENABLED')
      case 'RESTRICTIONS:ON':
      case 'RESTRICTIONS:ENABLE':
        this.restrictions = true
        return this.emit('RESTRICTIONS:ENABLED')
      case 'RESTRICTIONS:OFF':
      case 'RESTRICTIONS:DISABLE':
        if (this.auto) return this.emit('ERROR:CANNOT_DISABLE_RESTRICTIONS_IN_AUTO')
        this.restrictions = false
        this.emit('RESTRICTIONS:DISABLED')
        return this.emit('WARNING:SAFETY_BYPASSED')

      case 'CLEAR_STATE':
        this.abort()
        this.emit('STATE:CLEARED')
        return this.emit('PILLS:0/0')
      case 'EMERGENCY_STOP':
        this.abort()
        this.emit('EMERGENCY:STOPPED')
        return this.emit('PILLS:0/0')

      case 'START':
        if (this.emergencyActive) {
          this.emit('ERROR:EMERGENCY_ACTIVE_CANNOT_START')
          return this.emit('EMERGENCY:BLOCKED_START')
        }
        if (!this.auto) return this.emit('ERROR:START_REQUIRES_AUTO')
        this.startRequested = true
        return this.emit('AUTO:STARTED')
      case 'STOP':
        if (!this.auto) return this.emit('ERROR:STOP_REQUIRES_AUTO')
        this.abort()
        this.emit('AUTO:STOPPED')
        return this.emit('PILLS:0/0')
      case 'PAUSE':
        if (!this.auto) return this.emit('ERROR:PAUSE_REQUIRES_AUTO')
        this.pause()
        return this.emit('AUTO:PAUSED')
      case 'RESUME':
        if (!this.auto) return this.emit('ERROR:RESUME_REQUIRES_AUTO')
        this.resume()
        return this.emit('AUTO:RESUMED')
      case 'RESET':
        if (this.faults.emergencyButton) {
          this.stopHardware()
          return this.emit('ERROR:RESET_BLOCKED_BUTTON_PRESSED')
        }
        this.emergencyActive = false
        this.abort()
        this.pillOnScale = 0 // the operator clears the scale
        this.emit('SYSTEM:RESET_COMPLETE')
        this.emit('PILLS:0/0')
        return this.emit('ELEVATOR:RESET_TO_BOTTOM')
    }

    if (this.manualCommand(command)) return
    this.emit(`ERROR:UNKNOWN_CMD:${command}`)
  }

  private manualCommand(command: string): boolean {
    const warnIfAuto = (): void => {
      if (this.auto) this.emit('WARNING:MANUAL_CMD_IN_AUTO')
    }

    switch (command) {
      case 'DOSING_FWD':
      case 'DOSING_BWD':
        warnIfAuto()
        this.dosingStepsLeft = 0
        this.dosingContinuous = command === 'DOSING_FWD' ? 'FWD' : 'BWD'
        this.emit(`DOSING:${this.dosingContinuous}`)
        return true
      case 'DOSING_STOP':
        this.stopDosing()
        this.emit('DOSING:STOPPED')
        return true
      case 'DISPENSE_ONE':
        if (this.auto) {
          this.emit('ERROR:DISPENSE_REQUIRES_MANUAL')
        } else {
          this.dispenseOne()
          this.emit('DOSING:ONE_PILL')
        }
        return true

      case 'ELEVATOR_UP':
        warnIfAuto()
        if (this.restrictions && this.atTop) this.emit('ELEVATOR:BLOCKED_TOP')
        else this.moveElevator('up')
        return true
      case 'ELEVATOR_DOWN':
        warnIfAuto()
        if (this.restrictions && this.grinderSince !== null) {
          this.emit('ERROR:GRINDER_RUNNING_CANNOT_LOWER')
        } else if (this.restrictions && this.atBottom) this.emit('ELEVATOR:BLOCKED_BOTTOM')
        else this.moveElevator('down')
        return true
      case 'ELEVATOR_STOP':
        this.stopElevator()
        return true
      case 'HOME':
        if (this.restrictions && this.grinderSince !== null) {
          this.emit('ERROR:GRINDER_RUNNING_CANNOT_LOWER')
        } else if (this.restrictions && this.atBottom) {
          this.emit('HOMING:BLOCKED')
        } else {
          this.moveElevator('down')
          this.emit('HOMING:STARTED')
        }
        return true

      case 'GRINDER_ON':
        if (this.auto) {
          this.emit('WARNING:MANUAL_CMD_IN_AUTO')
        } else if (this.atTop && this.direction !== 'down') {
          this.startGrinder()
          this.emit('GRINDER:ON')
        } else if (!this.restrictions) {
          this.startGrinder()
          this.emit('GRINDER:ON:UNSAFE')
        } else {
          this.emit('GRINDER:BLOCKED_NOT_AT_TOP')
        }
        return true
      case 'GRINDER_OFF':
        this.stopGrinder()
        return true

      case 'TRANSFER_OPEN':
        warnIfAuto()
        this.openTransfer()
        return true
      case 'TRANSFER_CLOSE':
        this.closeTransfer()
        return true
      case 'CAP_PUSH':
        warnIfAuto()
        this.pushCap()
        return true
      case 'CAP_RETRACT':
        this.retractCap()
        return true

      case 'LOADCELL_TEST':
        this.emit(`WEIGHT:${this.readWeight().toFixed(2)}`)
        return true
      case 'LOADCELL_TARE':
        this.emit('LOADCELL:TARE_START')
        this.tare()
        return true
    }
    return false
  }

  private applySetting(name: string, params: string): boolean {
    const s = this.settings
    const numbers = params.split(',').map(Number)
    const pairs = params.split(',').map((part) => {
      const [key, value] = part.split(':')
      return { key, value: Number.parseInt(value, 10) }
    })
    const isCount = (value: number): boolean => Number.isFinite(value) && value >= 0

    switch (name) {
      case 'SET_DELAYS':
        for (const { key, value } of pairs) {
          const delay = DELAY_KEYS.find((candidate) => candidate === key)
          if (delay && isCount(value)) s[delay] = value
        }
        this.emit('DELAYS:UPDATED')
        break
      case 'SET_DOSING': {
        const [divisions, lot, speed] = numbers
        if (!Number.isFinite(divisions) || !Number.isFinite(lot)) return true
        if (divisions < 1 || divisions > WHEEL_DIVISIONS_MAX || lot < 1 || lot > LOT_SIZE_MAX) {
          this.emit('ERROR:DOSING_SETTINGS_OUT_OF_RANGE')
          return true
        }
        s.wheelDivisions = Math.trunc(divisions)
        s.lotSize = Math.trunc(lot)
        if (speed > 0) s.dosingSpeed = Math.trunc(speed)
        this.emit('DOSING:UPDATED')
        break
      }
      case 'SET_PROXIMITY': {
        const [down, up] = numbers
        if (!isCount(down) || !isCount(up)) return true
        s.proxDown = down
        s.proxUp = up
        this.emit('PROXIMITY:UPDATED')
        break
      }
      case 'SET_ELEVATOR': {
        const speed = pairs.find(({ key }) => key === 'speed')?.value
        if (speed !== undefined) {
          if (!(speed >= ELEVATOR_MIN_SPEED && speed <= ELEVATOR_MAX_SPEED)) {
            this.emit(
              `ERROR:ELEVATOR_SPEED_OUT_OF_RANGE:${ELEVATOR_MIN_SPEED}-${ELEVATOR_MAX_SPEED}`
            )
            return true
          }
          s.elevatorSpeed = speed
        }
        this.emit('ELEVATOR:UPDATED')
        break
      }
      case 'SET_TIMEOUTS':
        for (const { key, value } of pairs) {
          if (!isCount(value)) continue
          if (key === 'transfer_max') s.transferMax = value
          else if (key === 'cap_max') s.capMax = value
          else if (key === 'grinder_max') s.grinderMax = value
        }
        this.emit('TIMEOUTS:UPDATED')
        break
      case 'SET_LOADCELL': {
        const [calibration, deadband] = numbers
        if (!(calibration > 0)) {
          this.emit(`LOADCELL:CALIBRATION_INVALID:${params}`)
          return true
        }
        s.calibration = calibration
        if (deadband >= 0) s.deadband = deadband
        this.emit('LOADCELL:SETTINGS_SAVED')
        break
      }
      case 'SET_LED':
        this.emit(this.ledReply(params))
        return true
      default:
        return false
    }
    this.saveSettings()
    return true
  }

  /** LED colours are drawn from the app's own store, so the board only answers. */
  private ledReply(params: string): string {
    const [head, ...rest] = params.split(',')
    const values = rest.map(Number)
    const isByte = (value: number): boolean => value >= 0 && value <= 255
    const isLed = (value: number): boolean => value >= 0 && value < LED_COUNT

    if (head === 'CLEAR') return 'LED:CLEARED'
    if (head === 'SAVE') return 'LED:SAVED'
    if (head === 'BRIGHTNESS') {
      return isByte(values[0]) ? `LED:BRIGHTNESS_SET:${values[0]}` : 'LED:ERROR_INVALID_BRIGHTNESS'
    }
    if (head === 'ALL') {
      const valid = values.length === 3 && values.every(isByte)
      return valid ? `LED:ALL_SET:${values.join(',')}` : 'LED:ERROR_INVALID_COLOR'
    }
    if (head === 'RANGE') {
      const [start, end, ...rgb] = values
      const valid =
        isLed(start) && isLed(end) && start <= end && rgb.length === 3 && rgb.every(isByte)
      return valid ? `LED:RANGE_SET:${start}-${end}:${rgb.join(',')}` : 'LED:ERROR_INVALID_RANGE'
    }
    const valid = isLed(Number(head)) && values.length === 3 && values.every(isByte)
    return valid ? `LED:SET:${head}:${values.join(',')}` : 'LED:ERROR_INVALID_PARAMS'
  }

  private saveSettings(): void {
    this.onSettingsSaved?.({ ...this.settings })
  }

  // --------------------------------------------------------------- main loop

  private loop(): void {
    if (!this.emergencyActive) {
      if (this.auto) {
        if (!this.paused) {
          if (this.entryPending) {
            this.entryPending = false
            this.enterState()
          }
          this.transition()
          this.runMotors()
        }
      } else {
        this.runMotors()
      }
    }
    this.checkLimits()
    this.report()
  }

  private changeState(next: ControllerState): void {
    if (this.state === next) return
    this.state = next
    this.stateStart = this.now
    this.entryPending = true
    this.emit(`STATE:${next}`)
    if (next === 'DOSIF' || next === 'PESAJE' || next === 'TRASPASO') this.reportPills()
    this.reportExpectedDuration()
  }

  private reportExpectedDuration(): void {
    const expected = this.expectedDuration(this.state)
    if (expected > 0) this.emit(`PROGRESS:${this.state},${expected}`)
  }

  private expectedDuration(state: ControllerState): number {
    const s = this.settings
    const durations: Partial<Record<ControllerState, number>> = {
      ASCENSOR: s.elevUp,
      DOSIF: s.settle,
      PESAJE: s.weight,
      TRASPASO: s.transfer,
      MOLIENDA: s.grind,
      DESCARGA: s.elevDown,
      CIERRE: s.cap,
    }
    return durations[state] ?? 0
  }

  private enterState(): void {
    this.emit(`ENTRY:${this.state}`)
    switch (this.state) {
      case 'INICIO':
        return this.stopHardware()
      case 'ASCENSOR':
        return this.moveElevator('up')
      case 'DOSIF':
        this.dispenseOne()
        return this.emit(`DOSING:PILL_${this.pills + 1}`)
      case 'PESAJE':
        return this.emit('WEIGHT:START')
      case 'TRASPASO':
        return this.atTop ? this.openTransfer() : this.fail('ELEVADOR NO ARRIBA')
      case 'MOLIENDA':
        return this.atTop ? this.startGrinder() : this.fail('ELEVADOR NO ARRIBA')
      case 'DESCARGA':
        return this.moveElevator('down')
      case 'CIERRE':
        return this.pushCap()
      case 'RETIRO':
        this.stopHardware()
        this.emit('CYCLE:COMPLETE')
        return this.emit(`CYCLE:TOTAL_PILLS:${this.pills}`)
      case 'ERROR':
        this.stopHardware()
        return this.emit(`ERROR:${this.errorMessage ?? 'SYSTEM_IN_ERROR_STATE'}`)
    }
  }

  private transition(): void {
    // A state entered on this pass runs its entry actions before it can exit.
    if (this.entryPending) return

    const s = this.settings
    const elapsed = this.now - this.stateStart

    switch (this.state) {
      case 'INICIO':
        if (this.startRequested) {
          this.startRequested = false
          this.changeState('ASCENSOR')
        }
        break
      case 'ASCENSOR':
        if (this.atTop) {
          this.stopElevator()
          this.emit('ELEVATOR:REACHED_TOP')
          this.changeState('DOSIF')
        } else if (elapsed >= s.elevUp) {
          this.emit('ERROR:ELEVATOR_TIMEOUT_NOT_AT_TOP')
          this.fail('ELEVADOR NO SUBIO')
        }
        break
      case 'DOSIF':
        if (this.dosingStepsLeft > 0) {
          this.stateStart = this.now // settle time counts from the end of the turn
        } else if (elapsed >= s.settle) {
          this.emit('DOSING:COMPLETE_AND_SETTLED')
          this.changeState('PESAJE')
        }
        break
      case 'PESAJE':
        if (!this.faults.loadCellUnplugged && elapsed >= WEIGHT_STABLE_MS) {
          this.emit('WEIGHT:STABLE')
          this.changeState('TRASPASO')
        } else if (elapsed >= s.weight) {
          this.emit('WARNING:WEIGHT_TIMEOUT')
          this.changeState('TRASPASO')
        }
        break
      case 'TRASPASO':
        if (elapsed < s.transfer) break
        this.closeTransfer()
        this.pills++
        this.reportPills()
        if (this.pills < s.lotSize) {
          if (!this.faults.loadCellUnplugged) {
            this.tare()
            this.emit('LOADCELL:AUTO_TARE')
          }
          this.emit('CYCLE:NEXT_PILL')
          this.changeState('DOSIF')
        } else {
          this.emit('CYCLE:ALL_PILLS_COMPLETE')
          this.changeState('MOLIENDA')
        }
        break
      case 'MOLIENDA':
        if (!this.atTop) {
          this.stopGrinder()
          this.fail('ELEVADOR NO ARRIBA')
          break
        }
        if (elapsed < s.grind) break
        this.stopGrinder()
        this.changeState('DESCARGA')
        break
      case 'DESCARGA':
        if (this.atBottom) {
          this.stopElevator()
          this.changeState('CIERRE')
        } else if (elapsed >= s.elevDown) {
          this.emit('ERROR:ELEVATOR_DOWN_TIMEOUT_NOT_AT_BOTTOM')
          this.fail('ELEVADOR NO BAJO')
        }
        break
      case 'CIERRE':
        if (elapsed < s.cap) break
        this.retractCap()
        this.changeState('RETIRO')
        break
    }
  }

  private fail(message: string): void {
    this.stopElevator()
    this.errorMessage = message
    this.changeState('ERROR')
  }

  private pause(): void {
    if (this.paused || ['INICIO', 'RETIRO', 'ERROR'].includes(this.state)) return
    this.paused = true
    this.pausedDoseSteps = this.entryPending ? -1 : this.dosingStepsLeft
    this.stopHardware()
    this.emit('PAUSED:1')
    this.emit(`PAUSED_FROM:${this.state}`)
  }

  private resume(): void {
    if (!this.paused) return
    this.paused = false
    this.emit('PAUSED:0')
    this.emit(`RESUMING:${this.state}`)
    this.stateStart = this.now
    this.entryPending = false
    this.reportExpectedDuration()
    this.updatePosition()
    // Dosing again would drop a second pill, so only finish the turn
    if (this.state === 'DOSIF' && this.pausedDoseSteps >= 0) {
      this.dosingStepsLeft = this.pausedDoseSteps
    } else {
      this.enterState()
    }
  }

  /** Drops the batch: no pause, no pending start, no pills. */
  private abort(): void {
    this.stopHardware()
    this.paused = false
    this.startRequested = false
    this.pills = 0
    this.errorMessage = null
    this.changeState('INICIO')
  }

  // ---------------------------------------------------------------- hardware

  private runMotors(): void {
    const s = this.settings

    if (this.direction) {
      if (!this.faults.elevatorJammed) {
        const travel = (s.elevatorSpeed * MM_PER_STEP * STEP_MS) / 1000
        const next = this.distance + (this.direction === 'up' ? -travel : travel)
        this.distance = Math.min(TRAVEL_BOTTOM_MM, Math.max(TRAVEL_TOP_MM, next))
      }
    }
    this.updatePosition()
    this.checkElevatorLimits()

    if (this.dosingStepsLeft > 0) {
      this.dosingStepsLeft -= (s.dosingSpeed * STEP_MS) / 1000
      if (this.dosingStepsLeft <= 0) {
        this.dosingStepsLeft = 0
        this.pillOnScale += 0.94 + this.random() * 0.12
        this.emit('DOSING:COMPLETE')
      }
    }
  }

  /** Runs in every mode, also while paused or in an emergency. */
  private checkLimits(): void {
    const s = this.settings
    if (!this.restrictions) return
    if (this.grinderSince !== null && !this.atTop) {
      this.emit('ERROR:GRINDER_STOPPED_NOT_AT_TOP')
      this.stopGrinder()
    }
    const expired = (since: number | null, limit: number): boolean =>
      since !== null && limit > 0 && this.now - since >= limit
    if (expired(this.grinderSince, s.grinderMax)) {
      this.emit('GRINDER:TIMEOUT_PROTECTION')
      this.stopGrinder()
    }
    if (expired(this.transferSince, s.transferMax)) {
      this.emit('SOLENOID:Transfer:TIMEOUT_PROTECTION')
      this.closeTransfer()
    }
    if (expired(this.capSince, s.capMax)) {
      this.emit('SOLENOID:Cap:TIMEOUT_PROTECTION')
      this.retractCap()
    }
  }

  private updatePosition(): void {
    const { proxUp, proxDown } = this.settings
    this.atTop = this.distance <= proxUp + (this.atTop ? PROX_HYSTERESIS : 0)
    this.atBottom = this.distance >= proxDown - (this.atBottom ? PROX_HYSTERESIS : 0)
  }

  private checkElevatorLimits(): void {
    if (!this.restrictions) return
    if (this.direction === 'up' && this.atTop) {
      this.stopElevator()
      this.emit('ELEVATOR:AT_TOP')
    } else if (this.direction === 'down' && this.atBottom) {
      this.stopElevator()
      this.emit('ELEVATOR:AT_BOTTOM')
    } else if (!this.auto) {
      // In auto mode the state machine owns the timeout and reports the error.
      const limit = this.direction === 'up' ? this.settings.elevUp : this.settings.elevDown
      if (this.direction && this.now - this.moveStart > limit) {
        const end = this.direction === 'up' ? 'TOP' : 'BOTTOM'
        this.stopElevator()
        this.emit(`ELEVATOR:TIMEOUT_${end}`)
      }
    }
  }

  private moveElevator(direction: 'up' | 'down'): void {
    if (this.direction === direction) return
    this.direction = direction
    this.moveStart = this.now
    this.emit(`ELEVATOR:${direction.toUpperCase()} - SPEED:${this.settings.elevatorSpeed}`)
  }

  private stopElevator(): void {
    if (!this.direction) return
    this.direction = null
    this.emit('ELEVATOR:STOPPED')
  }

  private dispenseOne(): void {
    if (this.dosingStepsLeft > 0) return this.emit('DOSING:ALREADY_IN_PROGRESS')
    this.dosingContinuous = null
    this.dosingStepsLeft = Math.max(
      1,
      Math.trunc((STEPS_PER_REVOLUTION * 2) / this.settings.wheelDivisions)
    )
    this.emit(`DOSING:STEPS:${this.dosingStepsLeft}`)
  }

  private stopDosing(): void {
    this.dosingStepsLeft = 0
    this.dosingContinuous = null
  }

  private startGrinder(): void {
    this.grinderSince = this.now
    this.emit('GRINDER:ON')
    this.emit('GRINDER:START_PIN_STATE:1')
  }

  private stopGrinder(): void {
    this.grinderSince = null
    this.emit('GRINDER:OFF')
    this.emit('GRINDER:STOP_PIN_STATE:0')
  }

  private openTransfer(): void {
    this.transferSince = this.now
    this.pillOnScale = 0 // the pill is pushed off the scale into the jar
    this.emit('TRANSFER:OPEN')
  }

  private closeTransfer(): void {
    this.transferSince = null
    this.emit('TRANSFER:CLOSED')
  }

  private pushCap(): void {
    this.capSince = this.now
    this.emit('CAP:PUSHED')
  }

  private retractCap(): void {
    this.capSince = null
    this.emit('CAP:RETRACTED')
  }

  private stopHardware(): void {
    this.stopElevator()
    this.stopDosing()
    this.stopGrinder()
    this.closeTransfer()
    this.retractCap()
  }

  // ----------------------------------------------------------------- sensors

  private readWeight(): number {
    if (this.faults.loadCellUnplugged) return 0
    const noise = (this.random() - 0.5) * 0.02
    const counts = (this.pillOnScale + noise) * COUNTS_PER_GRAM
    const grams = (counts - this.tareOffset) / this.settings.calibration
    if (Math.abs(grams - this.weight) > this.settings.deadband) this.weight = grams
    return this.weight
  }

  private tare(): void {
    if (this.grinderSince !== null || this.transferSince !== null || this.capSince !== null) {
      return this.emit('ERROR:TARE_BLOCKED_PARTS_ON')
    }
    if (this.faults.loadCellUnplugged) return this.emit('LOADCELL:TARE_NOT_READY')
    this.tareOffset = this.pillOnScale * COUNTS_PER_GRAM
    this.weight = 0
    this.emit('LOADCELL:TARED')
  }

  // --------------------------------------------------------------- reporting

  private report(): void {
    if (this.now - this.lastProxRead >= 100) {
      this.lastProxRead = this.now
      this.updatePosition()
      const position = this.atTop ? 'UP' : this.atBottom ? 'DOWN' : 'MID'
      const distance = Math.round(this.distance)
      if (position !== this.reportedPosition || Math.abs(distance - this.reportedDistance) > 5) {
        this.reportedPosition = position
        this.reportedDistance = distance
        this.emit(`PROX:${distance},POS:${position}`)
      }
    }

    const dosing = this.dosingContinuous ?? (this.dosingStepsLeft > 0 ? 'FWD' : null)
    if (dosing && this.now - this.dosingReportedAt > 200) {
      this.emit(`DOSING:${dosing}`)
      this.dosingReportedAt = this.now
      this.dosingReported = true
    } else if (!dosing && this.dosingReported) {
      this.emit('DOSING:STOPPED')
      this.dosingReported = false
    }

    if (this.now - this.lastHeartbeat >= HEARTBEAT_INTERVAL) this.heartbeat()

    const weighing = this.state === 'PESAJE'
    if (weighing && this.faults.loadCellUnplugged && !this.loadCellWarned) {
      this.loadCellWarned = true
      this.emit('WARNING:NO_LOADCELL')
    }
    if ((weighing || !this.auto) && this.now - this.lastWeightReport >= (weighing ? 200 : 1000)) {
      this.lastWeightReport = this.now
      this.emit(`WEIGHT:${this.readWeight().toFixed(4)} g`)
    }
  }

  private heartbeat(): void {
    this.lastHeartbeat = this.now
    this.emit(`HB:${this.state},${this.now},R:${this.restrictions ? 'ON' : 'OFF'}`)
  }

  private reportPills(): void {
    this.emit(`PILLS:${this.pills}/${this.settings.lotSize}`)
  }
}
