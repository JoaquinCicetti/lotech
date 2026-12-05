import { applyMachineReport } from '@renderer/serial/machineReports'
import { SerialMessageParser } from '@renderer/serial/parser'
import { VirtualController } from '@renderer/simulator/VirtualController'
import { useAlarmStore } from '@renderer/store/alarmStore'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { usePillTrackingStore } from '@renderer/store/pillTrackingStore'
import { useUIStore } from '@renderer/store/uiStore'
import { AppMode, MachineState, SystemStatus } from '@renderer/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAlarm, getRejection } from './alarms'
import { getMachineStatus, getPermissions, MachineSnapshot } from './status'

vi.mock('sonner', () => ({ toast: { warning: vi.fn() } }))

const machine = useControllerStateStore
let board: VirtualController

function snapshot(overrides: Partial<MachineSnapshot> = {}): MachineSnapshot {
  return {
    ...machine.getState(),
    linkLost: false,
    mode: useUIStore.getState().currentMode,
    lotSize: 2,
    lastFault: useAlarmStore.getState().alarms.find((a) => a.severity === 'high') ?? null,
    ...overrides,
  }
}
const kind = (): string => getMachineStatus(snapshot()).kind
const can = (): ReturnType<typeof getPermissions> => getPermissions(snapshot())
const codes = (): string[] => useAlarmStore.getState().alarms.map((alarm) => alarm.code)

function runUntil(expected: string): void {
  for (let t = 0; t < 60_000 && kind() !== expected; t += 10) board.advance(10)
  expect(kind()).toBe(expected)
}

beforeEach(() => {
  machine.getState().clearForConnection()
  useAlarmStore.setState({ alarms: [] })
  usePillTrackingStore.setState({ currentCycle: null, isTracking: false, completedCycles: [] })
  useUIStore.setState({ currentMode: AppMode.MANUAL })
  board = new VirtualController({
    onLine: applyMachineReport,
    random: () => 0.5,
    settings: { lotSize: 2 },
  })
})

function startAuto(): void {
  board.receive('STATUS\nMODE:AUTO\nSTART\n')
  runUntil('running')
}

describe('what the interface says the machine is doing', () => {
  it('claims nothing until the machine answers', () => {
    expect(kind()).toBe('syncing')
    expect(can()).toMatchObject({ start: false, changeMode: false, manualControls: false })
  })

  it('finds a batch that was already running when the app connected', () => {
    board.receive('MODE:AUTO\nSTART\n')
    board.advance(3000)
    machine.getState().clearForConnection()
    useUIStore.setState({ currentMode: AppMode.MANUAL })

    board.receive('STATUS\n')
    expect(kind()).toBe('running')
    expect(can()).toMatchObject({ pause: true, start: false, settings: false })
  })

  it('follows a batch from start to finish', () => {
    startAuto()
    board.receive('PAUSE\n')
    expect(kind()).toBe('paused')
    board.receive('RESUME\n')
    runUntil('complete')
    expect(can()).toMatchObject({ start: false, reset: true })
    board.receive('RESET\n')
    expect(kind()).toBe('ready')
  })

  it('finds a pause and an emergency that happened before it connected', () => {
    startAuto()
    board.receive('PAUSE\n')
    machine.getState().clearForConnection()
    board.receive('STATUS\n')
    expect(kind()).toBe('paused')

    board.setFault('emergencyButton', true)
    machine.getState().clearForConnection()
    board.receive('STATUS\n')
    expect(kind()).toBe('stopped')
    board.receive('RESET\n')
    expect(can().reset).toBe(false)
  })

  it('still understands STATUS from older firmware', () => {
    applyMachineReport('STATUS:MODE:AUTO,STATE:PESAJE,PILLS:1')
    expect(kind()).toBe('running')
  })

  it('returns to a paused batch after a visit to manual', () => {
    startAuto()
    board.receive('MODE:MANUAL\n')
    expect(kind()).toBe('manual')
    board.receive('MODE:AUTO\n')
    expect(kind()).toBe('paused')
    board.receive('RESUME\n')
    runUntil('complete')
  })

  it('puts a lost connection above everything else', () => {
    startAuto()
    const lost = snapshot({ linkLost: true, isEmergencyStopped: true })
    expect(getMachineStatus(lost).kind).toBe('linkLost')
    expect(Object.values(getPermissions(lost)).some(Boolean)).toBe(false)
  })

  it('shows when the protections are off', () => {
    board.receive('STATUS\nRESTRICTIONS:OFF\n')
    expect(kind()).toBe('bypassed')
  })
})

describe('stopping', () => {
  it('does not allow a reset while the emergency button is pressed', () => {
    startAuto()
    board.setFault('emergencyButton', true)
    expect(kind()).toBe('stopped')
    expect(can().reset).toBe(false)
    expect(codes()).toContain('EMERGENCY_BUTTON')

    board.setFault('emergencyButton', false)
    expect(kind()).toBe('stopped')
    expect(can()).toMatchObject({ reset: true, start: false, manualControls: false })

    board.receive('RESET\n')
    expect(kind()).toBe('ready')
  })

  it('reports a stop only once the controller confirms it', () => {
    startAuto()
    machine.setState({ stopRequest: 'pending', isEmergencyStopped: true })
    expect(kind()).toBe('stopping')
    board.receive('EMERGENCY_STOP\n')
    expect(kind()).toBe('stopped')
  })

  it('keeps the record of an interrupted batch', () => {
    startAuto()
    usePillTrackingStore.getState().startNewCycle('A-1')
    board.receive('EMERGENCY_STOP\nRESET\n')
    expect(usePillTrackingStore.getState().completedCycles).toMatchObject([
      { lotNumber: 'A-1', result: 'stopped' },
    ])
  })
})

describe('faults and alarms', () => {
  it('explains a jammed elevator and waits for a reset', () => {
    board.setFault('elevatorJammed', true)
    board.receive('STATUS\nMODE:AUTO\nSTART\n')
    runUntil('fault')
    expect(getMachineStatus(snapshot()).title).toBe('El elevador no llegó arriba')
    expect(can()).toMatchObject({ start: false, reset: true })
    // Two messages, one problem
    expect(useAlarmStore.getState().alarms).toMatchObject([{ code: 'ELEVATOR_NOT_UP', count: 1 }])
  })

  it('warns about a missing scale without stopping the batch', () => {
    board.setFault('loadCellUnplugged', true)
    startAuto()
    runUntil('complete')
    expect(codes()).toEqual(expect.arrayContaining(['WEIGHT_TIMEOUT', 'LOAD_CELL']))
    expect(useAlarmStore.getState().alarms.every((a) => a.severity === 'medium')).toBe(true)
  })

  it('notices that the controller restarted during a batch', () => {
    startAuto()
    usePillTrackingStore.getState().startNewCycle('A-2')
    applyMachineReport('LOTECH Controller v1.0')
    expect(codes()).toContain('CONTROLLER_RESTARTED')
    expect(kind()).toBe('syncing')
    expect(usePillTrackingStore.getState().completedCycles).toMatchObject([
      { lotNumber: 'A-2', result: 'fault' },
    ])
  })

  it('keeps the record of a batch that starts while the simulator is connecting', () => {
    startAuto()
    usePillTrackingStore.getState().startNewCycle('DEMO')
    board.announce()
    expect(codes()).toEqual([])
    expect(usePillTrackingStore.getState().currentCycle?.lotNumber).toBe('DEMO')
  })

  it('does not raise an alarm when the controller powers up with no batch', () => {
    applyMachineReport('LOTECH Controller v1.0')
    expect(codes()).toEqual([])
  })

  it('tells refused commands apart from alarms', () => {
    expect(getAlarm('ERROR:START_REQUIRES_AUTO')).toBeNull()
    expect(getRejection('ERROR:START_REQUIRES_AUTO')).toContain('Auto')
    expect(getAlarm('ERROR:SOMETHING_NEW')).toMatchObject({ severity: 'high' })
    expect(getAlarm('HB:INICIO,5000,R:ON')).toBeNull()
  })

  it('keeps an alarm until it is acknowledged', () => {
    const alarm = getAlarm('WARNING:WEIGHT_TIMEOUT')!
    const { raise } = useAlarmStore.getState()
    raise(alarm)
    useAlarmStore.getState().acknowledge(useAlarmStore.getState().alarms[0].id)
    raise(alarm)
    expect(useAlarmStore.getState().alarms.map((a) => a.acknowledged)).toEqual([false, true])
  })
})

it('reports elevator movement instead of reading it as a setting', () => {
  expect(SerialMessageParser.parseElevator('ELEVATOR:UP - SPEED:800')).toBeNull()
  expect(
    SerialMessageParser.parseMessage('ELEVATOR:UP - SPEED:800', {
      state: MachineState.INICIO,
    } as SystemStatus)?.hardware?.elevator
  ).toBe('MOVING_UP')
})
