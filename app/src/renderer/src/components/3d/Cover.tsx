import { useFrame } from '@react-three/fiber'
import { PROCESS_STATES } from '@renderer/constants/states'
import { useMachine } from '@renderer/hooks/useMachine'
import { useConnectionStore } from '@renderer/store/connectionStore'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import { CoverView, useCoverStore } from '@renderer/store/coverStore'
import { useSettingsStore } from '@renderer/store/settingsStore'
import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { ELEVATOR_UNITS_TO_SCENE } from './animation/constants'
import { createShell, Shell } from './coverShell'
import { LED_POSITIONS, ledColors } from './ledStrip'

const OPACITY: Record<CoverView, number> = { closed: 1, clear: 0.16, off: 0 }
const FADE_SPEED = 5

/** What the machine would show on its own screen */
function useScreenText(): { title: string; value: string; note: string } {
  const { snapshot, status } = useMachine()
  const isConnected = useConnectionStore((state) => state.isConnected)
  const weight = useControllerStateStore((state) => state.currentWeight)
  if (!isConnected) return { title: 'Lotec', value: '—', note: 'Sin conexión' }

  const stage = PROCESS_STATES.find(({ id }) => id === snapshot.machineState)
  return {
    title: status.kind === 'running' && stage ? stage.name : status.title,
    value: `${snapshot.pillCount} / ${snapshot.lotSize}`,
    note: `Último peso ${weight.toFixed(3)} g`,
  }
}

/** The outer cover. Goes inside the machine's group. */
export const Cover: React.FC = () => {
  const view = useCoverStore((state) => state.view)
  const led = useSettingsStore((state) => state.led)
  const [shell, setShell] = useState<Shell | null>(null)
  const opacity = useRef(0)
  const isNeeded = view !== 'off'

  useEffect(() => {
    if (!isNeeded || shell) return
    let isGone = false
    createShell(LED_POSITIONS)
      .then((created) => {
        if (isGone) return created.dispose()
        created.setOpacity(0)
        setShell(created)
      })
      .catch((error) => console.error('No se pudo dibujar la cubierta:', error))
    return () => {
      isGone = true
    }
  }, [isNeeded, shell])

  useEffect(() => () => shell?.dispose(), [shell])

  useEffect(() => shell?.setLights(ledColors(led), led.brightness / 255), [shell, led])

  const { title, value, note } = useScreenText()
  useEffect(() => shell?.setScreen({ title, value, note }), [shell, title, value, note])

  useFrame((_, delta) => {
    if (!shell) return
    const target = OPACITY[view]
    const next = THREE.MathUtils.damp(opacity.current, target, FADE_SPEED, Math.min(delta, 0.1))
    opacity.current = Math.abs(next - target) < 0.002 ? target : next
    shell.setOpacity(opacity.current)
  })

  return shell && <primitive object={shell.group} scale={ELEVATOR_UNITS_TO_SCENE} />
}
