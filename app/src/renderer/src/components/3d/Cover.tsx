import { useFrame } from '@react-three/fiber'
import { PROCESS_STATES } from '@renderer/constants/states'
import { useMachine } from '@renderer/hooks/useMachine'
import { StatusTone } from '@renderer/machine/status'
import { useConnectionStore } from '@renderer/store/connectionStore'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { CoverView, useCoverStore } from '@renderer/store/coverStore'
import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { ELEVATOR_UNITS_TO_SCENE } from './animation/constants'
import { createShell, Shell } from './coverShell'

const OPACITY: Record<CoverView, number> = { closed: 1, clear: 0.16, off: 0 }
const FADE_SPEED = 5

/** The ring on the top, with the same meanings as the banner of the app */
const RING: Record<StatusTone, string> = {
  critical: '#e5252f',
  warning: '#f2a31b',
  action: '#2f9be0',
  running: '#3fbf6a',
  idle: '#e3eaee',
}
const RING_OFF = '#3a4247'

interface Display {
  title: string
  value: string
  note: string
  ring: string
}

/** What the machine would show on its own screen and ring */
function useDisplay(): Display {
  const { snapshot, status } = useMachine()
  const isConnected = useConnectionStore((state) => state.isConnected)
  const weight = useControllerStateStore((state) => state.currentWeight)
  if (!isConnected) {
    return { title: 'Lotec', value: '—', note: 'Sin conexión', ring: RING_OFF }
  }

  const stage = PROCESS_STATES.find(({ id }) => id === snapshot.machineState)
  return {
    title: status.kind === 'running' && stage ? stage.name : status.title,
    value: `${snapshot.pillCount} / ${snapshot.lotSize}`,
    note: `Último peso ${weight.toFixed(3)} g`,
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

  const { title, value, note, ring } = useDisplay()
  useEffect(() => shell?.setScreen({ title, value, note }), [shell, title, value, note])
  useEffect(() => shell?.setStatus(ring), [shell, ring])

  useFrame((_, delta) => {
    if (!shell) return
    const target = OPACITY[view]
    const next = THREE.MathUtils.damp(opacity.current, target, FADE_SPEED, Math.min(delta, 0.1))
    opacity.current = Math.abs(next - target) < 0.002 ? target : next
    shell.setOpacity(opacity.current)
  })

  return shell && <primitive object={shell.group} scale={ELEVATOR_UNITS_TO_SCENE} />
}
