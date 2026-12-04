import { useFrame } from '@react-three/fiber'
import { CapStatus } from '@renderer/serial/commands'
import { MachineState, SystemStatus } from '@renderer/types'
import React, { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'

// All in the model's own units (mm)
const HOLDER_TO_JAR = 97.5
const LID_HEIGHT = 5
/** How far the narrow part of the lid drops into the mouth of the jar */
const SEAT_DEPTH = 2.5

const SLIDE_SPEED = 130 // mm/s
const DROP_SPEED = 15 // mm/s

const moveTowards = (current: number, target: number, step: number): number =>
  current + THREE.MathUtils.clamp(target - current, -step, step)

interface JarLidsProps {
  nodes: Record<string, THREE.Object3D>
  systemStatus: SystemStatus
}

/**
 * Slides the bottom lid of the stack onto the jar in the last stage, where it stays until
 * the next batch. The machine has no sensor for the lid, so this follows the stage.
 */
export const JarLids: React.FC<JarLidsProps> = (props) => {
  const { nodes, systemStatus } = props
  const { state, hardware } = systemStatus
  const slide = useRef(0)
  const seat = useRef(0)
  const stackDrop = useRef(0)

  // Pale plastic, so a capped jar is easy to tell from an open one
  useLayoutEffect(() => {
    const material = new THREE.MeshStandardMaterial({ color: '#e9edf0', roughness: 0.45 })
    for (const name of ['Body1047', 'Body1049']) (nodes[name] as THREE.Mesh).material = material
    return () => material.dispose()
  }, [nodes])

  useFrame((_, frameDelta) => {
    const delta = Math.min(frameDelta, 0.1)
    const lid = nodes['Body1047']
    const nextLid = nodes['Body1049']
    const jar = nodes['Frasco_FINAL_ABSOLUTO_318_v5']
    const hookDistance = nodes['Body1050'].position.x

    const isCapping = state === MachineState.CIERRE
    const isPushed = hardware?.cap === CapStatus.PUSHED

    if (state === MachineState.RETIRO || (isCapping && isPushed)) {
      slide.current = moveTowards(slide.current, HOLDER_TO_JAR, SLIDE_SPEED * delta)
    } else if (!isCapping) {
      // A new batch has a new jar and a full stack
      slide.current = 0
      seat.current = 0
      stackDrop.current = 0
    }

    const isOverJar = slide.current === HOLDER_TO_JAR
    if (isOverJar) {
      seat.current = moveTowards(seat.current, SEAT_DEPTH, DROP_SPEED * delta)
      // The next lid falls into place once the hook is out of its way
      if (hookDistance < 1) {
        stackDrop.current = moveTowards(stackDrop.current, LID_HEIGHT, DROP_SPEED * delta)
      }
    }

    // In these nodes, -Y points at the jar and -Z points up
    lid.position.y = -Math.max(slide.current, hookDistance)
    lid.position.z = seat.current + (isOverJar ? jar.position.z : 0)
    nextLid.position.z = stackDrop.current
  })

  return null
}
