import { SerialMessageParser } from '@renderer/serial/parser'
import { MachineState, SystemStatus } from '@renderer/types'
import { beforeEach, describe, expect, it } from 'vitest'
import { ControllerSettings, VirtualController } from './VirtualController'

let lines: string[]
let saved: ControllerSettings | null

function createController(settings: Partial<ControllerSettings> = {}): VirtualController {
  return new VirtualController({
    onLine: (line) => lines.push(line),
    onSettingsSaved: (value) => (saved = value),
    random: () => 0.5,
    settings,
  })
}

function runUntil(board: VirtualController, state: string, limitMs = 120_000): void {
  for (let t = 0; t < limitMs && board.currentState !== state; t += 10) board.advance(10)
  expect(board.currentState).toBe(state)
}

function startAuto(board: VirtualController): void {
  board.receive('MODE:AUTO\n')
  board.receive('START\n')
}

const states = (): string[] =>
  lines.filter((line) => line.startsWith('STATE:')).map((line) => line.slice(6))

beforeEach(() => {
  lines = []
  saved = null
})

describe('automatic cycle', () => {
  it('visits the stages in order and repeats dosing for each pill', () => {
    const board = createController({ lotSize: 2 })
    startAuto(board)
    runUntil(board, 'RETIRO')
    board.advance(50)

    const perPill = ['DOSIF', 'PESAJE', 'TRASPASO']
    expect(states()).toEqual([
      'ASCENSOR',
      ...perPill,
      ...perPill,
      'MOLIENDA',
      'DESCARGA',
      'CIERRE',
      'RETIRO',
    ])
    expect(lines).toContain('PILLS:2/2')
    expect(lines).toContain('CYCLE:COMPLETE')
    expect(lines.some((line) => line.startsWith('ERROR:'))).toBe(false)
  })

  it('can run again after RESET', () => {
    const board = createController({ lotSize: 1 })
    startAuto(board)
    runUntil(board, 'RETIRO')
    board.receive('RESET')
    expect(board.currentState).toBe('INICIO')
    board.receive('START')
    runUntil(board, 'RETIRO')
  })

  it('needs auto mode', () => {
    const board = createController()
    board.receive('START')
    board.advance(1000)
    expect(lines).toContain('ERROR:START_REQUIRES_AUTO')
    expect(board.currentState).toBe('INICIO')
  })

  it('freezes while paused and finishes after resuming', () => {
    const board = createController({ lotSize: 1 })
    startAuto(board)
    runUntil(board, 'MOLIENDA')
    board.receive('PAUSE')
    board.advance(60_000)
    expect(board.currentState).toBe('MOLIENDA')
    board.receive('RESUME')
    runUntil(board, 'RETIRO')
  })

  it('runs again after being paused and reset', () => {
    const board = createController({ lotSize: 1 })
    startAuto(board)
    runUntil(board, 'MOLIENDA')
    board.receive('PAUSE')
    board.receive('RESET')
    board.receive('START')
    runUntil(board, 'RETIRO')
  })
})

describe('interrupting a batch', () => {
  const count = (text: string): number => lines.filter((line) => line === text).length

  it.each(['RESET', 'STOP', 'EMERGENCY_STOP', 'CLEAR_STATE'])(
    'starts a full new batch after a pause and %s',
    (command) => {
      const board = createController({ lotSize: 2 })
      startAuto(board)
      runUntil(board, 'TRASPASO')
      board.advance(1500)
      board.receive('PAUSE')
      board.receive(command)
      expect(board.currentState).toBe('INICIO')
      lines = []
      board.receive('START')
      runUntil(board, 'RETIRO')
      expect(count('CYCLE:NEXT_PILL')).toBe(1)
      expect(lines).toContain('PILLS:2/2')
    }
  )

  it.each([
    ['while the wheel turns', 50],
    ['while the pill settles', 800],
  ])('drops one pill when paused %s', (_when, ms) => {
    const board = createController({ lotSize: 1 })
    startAuto(board)
    runUntil(board, 'DOSIF')
    board.advance(ms)
    board.receive('PAUSE')
    board.receive('RESUME')
    runUntil(board, 'RETIRO')
    expect(count('DOSING:COMPLETE')).toBe(1)
    expect(lines.filter((line) => line.startsWith('DOSING:STEPS:'))).toHaveLength(1)
  })

  it('stays paused after a visit to manual, then repeats the whole stage', () => {
    const board = createController({ lotSize: 1 })
    startAuto(board)
    runUntil(board, 'MOLIENDA')
    board.advance(1000)
    board.receive('MODE:MANUAL')
    board.advance(60_000)
    board.receive('MODE:AUTO')
    board.advance(60_000)
    expect(board.currentState).toBe('MOLIENDA')

    lines = []
    board.receive('RESUME')
    expect(lines).toContain('GRINDER:ON')
    board.advance(4900)
    expect(board.currentState).toBe('MOLIENDA')
    runUntil(board, 'RETIRO')
  })

  it('stops what was started by hand when entering auto', () => {
    const board = createController()
    board.receive('ELEVATOR_UP')
    board.advance(4000)
    board.receive('GRINDER_ON')
    lines = []
    board.receive('MODE:AUTO')
    expect(lines).toContain('GRINDER:OFF')
  })

  it('stops with an error, not an extra pill, if the elevator is no longer up', () => {
    const board = createController({ lotSize: 1 })
    startAuto(board)
    runUntil(board, 'PESAJE')
    board.receive('ELEVATOR_DOWN')
    runUntil(board, 'ERROR')
    board.advance(50)
    expect(lines).toContain('ERROR:ELEVADOR NO ARRIBA')
    expect(count('DOSING:COMPLETE')).toBe(1)
  })

  it('stops the grinder with an error if the elevator leaves the top', () => {
    const board = createController({ lotSize: 1 })
    startAuto(board)
    runUntil(board, 'MOLIENDA')
    board.advance(100)
    expect(lines).toContain('GRINDER:ON')
    board.receive('SET_PROXIMITY:300,50') // The elevator is at about 100 mm
    board.advance(50)
    expect(lines).toContain('GRINDER:OFF')
    expect(lines).toContain('ERROR:ELEVADOR NO ARRIBA')
  })
})

describe('faults', () => {
  it('stops with an error when the elevator jams', () => {
    const board = createController()
    board.setFault('elevatorJammed', true)
    startAuto(board)
    runUntil(board, 'ERROR')
    board.advance(50)
    expect(lines).toContain('ERROR:ELEVADOR NO SUBIO')

    board.setFault('elevatorJammed', false)
    board.receive('RESET')
    board.receive('START')
    runUntil(board, 'DOSIF')
  })

  it('carries on without a load cell after the weighing timeout', () => {
    const board = createController({ lotSize: 1 })
    board.setFault('loadCellUnplugged', true)
    startAuto(board)
    runUntil(board, 'RETIRO')
    expect(lines).toContain('WARNING:NO_LOADCELL')
    expect(lines).toContain('WARNING:WEIGHT_TIMEOUT')
  })

  it('stays blocked after the emergency button is released, until RESET', () => {
    const board = createController({ lotSize: 1 })
    startAuto(board)
    runUntil(board, 'DOSIF')
    board.setFault('emergencyButton', true)
    board.setFault('emergencyButton', false)
    board.advance(60_000)
    expect(board.currentState).toBe('DOSIF')
    board.receive('START')
    expect(lines).toContain('ERROR:EMERGENCY_ACTIVE_CANNOT_START')

    board.receive('RESET')
    board.receive('START')
    runUntil(board, 'RETIRO')
  })
})

describe('emergency', () => {
  it('refuses everything that moves, and a reset while the button is pressed', () => {
    const board = createController()
    board.setFault('emergencyButton', true)
    for (const command of [
      'GRINDER_ON',
      'CAP_PUSH',
      'TRANSFER_OPEN',
      'ELEVATOR_UP',
      'ELEVATOR_DOWN',
      'HOME',
      'DISPENSE_ONE',
      'DOSING_FWD',
      'DOSING_BWD',
      'RESUME',
    ]) {
      lines = []
      board.receive(command)
      expect(lines).toEqual(['ERROR:EMERGENCY_ACTIVE_CANNOT_MOVE'])
    }

    board.receive('RESET')
    expect(lines).toContain('ERROR:RESET_BLOCKED_BUTTON_PRESSED')
    board.setFault('emergencyButton', false)
    lines = []
    board.receive('CAP_PUSH')
    expect(lines).toEqual(['ERROR:EMERGENCY_ACTIVE_CANNOT_MOVE'])

    board.receive('RESET')
    board.receive('CAP_PUSH')
    expect(lines).toContain('CAP:PUSHED')
  })
})

describe('manual control', () => {
  it('does not start the grinder while the elevator goes down', () => {
    const board = createController()
    board.receive('ELEVATOR_UP')
    board.advance(4000)
    board.receive('ELEVATOR_DOWN')
    board.receive('GRINDER_ON')
    expect(lines).toContain('GRINDER:BLOCKED_NOT_AT_TOP')
    expect(lines).not.toContain('GRINDER:ON')
  })

  it('does not zero the scale while the grinder runs', () => {
    const board = createController()
    board.receive('ELEVATOR_UP')
    board.advance(4000)
    board.receive('GRINDER_ON')
    board.receive('LOADCELL_TARE')
    expect(lines).toContain('ERROR:TARE_BLOCKED_PARTS_ON')
    expect(lines).not.toContain('LOADCELL:TARED')
  })

  it('does not lower the elevator while the grinder runs', () => {
    const board = createController()
    board.receive('ELEVATOR_UP')
    board.advance(4000)
    board.receive('GRINDER_ON')
    board.receive('ELEVATOR_DOWN')
    expect(lines).toContain('ERROR:GRINDER_RUNNING_CANNOT_LOWER')
  })

  it('stops a grinder started without protections when they are turned back on', () => {
    const board = createController()
    board.receive('RESTRICTIONS:OFF')
    board.receive('GRINDER_ON')
    board.receive('RESTRICTIONS:ON')
    board.advance(10)
    expect(lines).toContain('ERROR:GRINDER_STOPPED_NOT_AT_TOP')
  })

  it('only grinds with the elevator at the top', () => {
    const board = createController()
    board.receive('GRINDER_ON')
    expect(lines).toContain('GRINDER:BLOCKED_NOT_AT_TOP')

    board.receive('ELEVATOR_UP')
    board.advance(4000)
    expect(lines).toContain('ELEVATOR:AT_TOP')
    lines = []
    board.receive('GRINDER_ON')
    expect(lines).toContain('GRINDER:ON')
  })

  it('stops the grinder at its protection timeout', () => {
    const board = createController({ grinderMax: 2000 })
    board.receive('ELEVATOR_UP')
    board.advance(4000)
    board.receive('GRINDER_ON')
    board.advance(2100)
    expect(lines).toContain('GRINDER:TIMEOUT_PROTECTION')
  })

  it('weighs a dispensed pill and tares it away', () => {
    const board = createController()
    board.receive('DISPENSE_ONE')
    board.advance(1000)
    lines = []
    board.receive('LOADCELL_TEST')
    expect(lines).toEqual(['WEIGHT:1.00'])
    board.receive('LOADCELL_TARE')
    lines = []
    board.receive('LOADCELL_TEST')
    expect(lines).toEqual(['WEIGHT:0.00'])
  })

  it('does not allow removing restrictions in auto mode', () => {
    const board = createController()
    board.receive('MODE:AUTO')
    board.receive('RESTRICTIONS:OFF')
    expect(lines).toContain('ERROR:CANNOT_DISABLE_RESTRICTIONS_IN_AUTO')
  })
})

describe('settings', () => {
  it('stores what it is sent and reads it back', () => {
    const board = createController()
    board.receive('SET_DELAYS:settle:100,grind:900')
    board.receive('SET_DOSING:40,7,1200')
    lines = []
    board.receive('GET:DELAYS')
    board.receive('GET:DOSING')
    expect(SerialMessageParser.parseDelays(lines[0])).toMatchObject({ settle: 100, grind: 900 })
    expect(SerialMessageParser.parseDosing(lines[1])).toEqual({
      divisions: 40,
      lot_size: 7,
      motor_speed: 1200,
    })
    expect(saved).toMatchObject({ settle: 100, lotSize: 7 })
  })

  it('rejects bad input without changing anything', () => {
    const board = createController()
    const before = { ...board.settings }
    board.receive('SET_ELEVATOR:speed:99999')
    board.receive('SET_DOSING:abc')
    board.receive('SET_LOADCELL:0,0')
    board.receive('NOPE')
    expect(board.settings).toEqual(before)
    expect(lines).toContain('ERROR:UNKNOWN_CMD:NOPE')
  })
})

describe('as seen by the app parser', () => {
  it('shows every stage, the final count and the grinder running', () => {
    const board = createController({ lotSize: 2 })
    startAuto(board)
    runUntil(board, 'RETIRO')

    let status: SystemStatus = {
      state: MachineState.INICIO,
      pillCount: 0,
      sensors: {
        posAlta: false,
        posBaja: true,
        weightStable: false,
        frascoVacio: true,
        pastillasCargadas: true,
      },
    }
    const seen = new Set<MachineState>()
    const grinderDuring = new Set<MachineState>()
    let heaviest = 0
    for (const line of lines) {
      status = { ...status, ...SerialMessageParser.parseMessage(line, status) }
      seen.add(status.state)
      heaviest = Math.max(heaviest, status.weight ?? 0)
      if (status.hardware?.grinder === 'ON') grinderDuring.add(status.state)
    }

    expect(seen).toEqual(new Set(Object.values(MachineState)))
    expect(status.pillCount).toBe(2)
    expect(heaviest).toBeCloseTo(1, 1)
    expect([...grinderDuring]).toEqual([MachineState.MOLIENDA])
    expect(status.sensors.posBaja).toBe(true)
  })
})
