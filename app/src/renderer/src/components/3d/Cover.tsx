import { ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { PROCESS_STATES } from '@renderer/constants/states'
import { useMachine } from '@renderer/hooks/useMachine'
import { StatusTone } from '@renderer/machine/status'
import { useConnectionStore } from '@renderer/store/connectionStore'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { CoverView, useCoverStore } from '@renderer/store/coverStore'
import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { ELEVATOR_UNITS_TO_SCENE } from './animation/constants'
import { BUTTON_AREAS, BUTTON_HEIGHT, CoverButton } from './coverControls'
import { createShell, Shell } from './coverShell'

const OPACITY: Record<CoverView, number> = { closed: 1, clear: 0.16, off: 0 }
const FADE_SPEED = 5

/** The ring on the top, with the same meanings as the banner of the app */
const RING: Record<StatusTone, string> = {
  critical: '#e5252f',
  warning: '#f2a31b',
  action: '#2f9be0',
  running: '#3fbf6a',
  idle: '#1a4f92',
}
const RING_OFF = '#3a4247'

interface Display {
  title: string
  value: string
  ring: string
}

/** What the machine would show on its own screen and ring */
function useDisplay(): Display {
  const { snapshot, status } = useMachine()
  const isConnected = useConnectionStore((state) => state.isConnected)
  if (!isConnected) {
    return { title: 'Sin conexión', value: '—', ring: RING_OFF }
  }

  const stage = PROCESS_STATES.find(({ id }) => id === snapshot.machineState)
  return {
    title: status.kind === 'running' && stage ? stage.name : status.title,
    value: `${snapshot.pillCount}/${snapshot.lotSize}`,
    ring: RING[status.tone],
  }
}

/** The outer cover. Goes inside the machine's group. */
export const Cover: React.FC = () => {
  const view = useCoverStore((state) => state.view)
  const [shell, setShell] = useState<Shell | null>(null)
  const opacity = useRef(0)
  const isNeeded = view !== 'off'

  useEffect(() => {
    if (!isNeeded || shell) return
    const created = createShell()
    created.setOpacity(0)
    setShell(created)
  }, [isNeeded, shell])

  useEffect(() => () => shell?.dispose(), [shell])

  const { title, value, ring } = useDisplay()
  useEffect(() => shell?.controls.setScreen({ title, value }), [shell, title, value])
  useEffect(() => shell?.setStatus(ring), [shell, ring])

  useFrame((_, delta) => {
    if (!shell) return
    const target = OPACITY[view]
    const next = THREE.MathUtils.damp(opacity.current, target, FADE_SPEED, Math.min(delta, 0.1))
    opacity.current = Math.abs(next - target) < 0.002 ? target : next
    shell.setOpacity(opacity.current)
  })

  if (!shell) return null
  return (
    <group scale={ELEVATOR_UNITS_TO_SCENE}>
      <primitive object={shell.group} />
      {isNeeded && <CoverButtons shell={shell} />}
    </group>
  )
}

const BUTTONS: CoverButton[] = ['run', 'stop']
const PRESS_MS = 160
/** Turning the view can start on a button. That is not a press. */
const MAX_DRAG = 6

/** Invisible areas over the two buttons. They only face forwards, like the real ones. */
const CoverButtons: React.FC<{ shell: Shell }> = ({ shell }) => {
  const canvas = useThree((state) => state.gl.domElement)
  const { can } = useMachine()
  const isHeld = useControllerStateStore((state) => state.emergencyButtonHeld)
  const [hovered, setHovered] = useState<CoverButton | null>(null)
  const { controls } = shell

  const hints: Record<CoverButton, string> = {
    run: can.pause
      ? 'Pausar'
      : can.resume
        ? 'Reanudar'
        : can.start
          ? 'Iniciar lote'
          : 'Iniciar o pausar',
    stop: isHeld ? 'Soltar el botón de emergencia' : 'Botón de emergencia',
  }
  const hint = hovered ? hints[hovered] : ''

  useEffect(() => controls.setPressed('stop', isHeld), [controls, isHeld])
  useEffect(() => controls.setHovered(hovered), [controls, hovered])
  useEffect(() => {
    canvas.style.cursor = hint ? 'pointer' : ''
    canvas.title = hint
    return () => {
      canvas.style.cursor = ''
      canvas.title = ''
    }
  }, [canvas, hint])

  const press = (button: CoverButton, event: ThreeEvent<MouseEvent>): void => {
    if (event.delta > MAX_DRAG) return
    event.stopPropagation()
    useCoverStore.getState().onButton?.(button)
    if (button === 'stop') return
    controls.setPressed(button, true)
    setTimeout(() => controls.setPressed(button, false), PRESS_MS)
  }

  return (
    <group matrix={shell.controlsMatrix} matrixAutoUpdate={false}>
      {BUTTONS.map((button) => (
        <mesh
          key={button}
          position={[BUTTON_AREAS[button].x, 0, BUTTON_HEIGHT]}
          onClick={(event) => press(button, event)}
          onPointerOver={() => setHovered(button)}
          onPointerOut={() => setHovered((current) => (current === button ? null : current))}
        >
          <circleGeometry args={[BUTTON_AREAS[button].radius, 32]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      ))}
    </group>
  )
}
