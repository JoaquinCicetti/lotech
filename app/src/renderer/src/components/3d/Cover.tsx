import { useFrame } from '@react-three/fiber'
import { CoverView, useCoverStore } from '@renderer/store/coverStore'
import { useSettingsStore } from '@renderer/store/settingsStore'
import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { ELEVATOR_UNITS_TO_SCENE } from './animation/constants'
import { createShell, Shell } from './coverShell'
import { LED_POSITIONS, ledColors } from './ledStrip'

const OPACITY: Record<CoverView, number> = { closed: 1, clear: 0.16, off: 0 }
const FADE_SPEED = 5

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

  useFrame((_, delta) => {
    if (!shell) return
    const target = OPACITY[view]
    const next = THREE.MathUtils.damp(opacity.current, target, FADE_SPEED, Math.min(delta, 0.1))
    opacity.current = Math.abs(next - target) < 0.002 ? target : next
    shell.setOpacity(opacity.current)
  })

  return shell && <primitive object={shell.group} scale={ELEVATOR_UNITS_TO_SCENE} />
}
