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
/** The jar has to be this close to the bottom to take a lid, and this far to have left it */
const JAR_IS_DOWN = 4
const JAR_HAS_LEFT = 8

const SLIDE_SPEED = 130 // mm/s
const DROP_SPEED = 15 // mm/s
const FADE_SPEED = 3 // per second

const moveTowards = (current: number, target: number, step: number): number =>
  current + THREE.MathUtils.clamp(target - current, -step, step)

interface JarLidsProps {
  nodes: Record<string, THREE.Object3D>
  systemStatus: SystemStatus
}

/**
 * Slides the bottom lid of the stack onto the jar when the solenoid pushes it, in a batch or
 * by hand. It stays there until somebody would have taken the jar: when the batch is cleared
 * or the elevator goes up again. The machine has no sensor for the lid, so this is a guess.
 */
export const JarLids: React.FC<JarLidsProps> = (props) => {
  const { nodes, systemStatus } = props
  const { state, hardware } = systemStatus
  const isCapping = useRef(false)
  const isLeaving = useRef(false)
  const lastState = useRef<MachineState | null>(null)
  const slide = useRef(0)
  const seat = useRef(0)
  const stackDrop = useRef(0)
  const lidMaterial = useRef<THREE.MeshStandardMaterial | null>(null)

  // Pale plastic, so a capped jar is easy to tell from an open one
  useLayoutEffect(() => {
    const material = new THREE.MeshStandardMaterial({ color: '#e9edf0', roughness: 0.45 })
    const fading = material.clone()
    fading.transparent = true
    lidMaterial.current = fading
    const lid = nodes['Body1047'] as THREE.Mesh
    const nextLid = nodes['Body1049'] as THREE.Mesh
    lid.material = fading
    nextLid.material = material
    return () => {
      material.dispose()
      fading.dispose()
    }
  }, [nodes])

  useFrame((_, frameDelta) => {
    const delta = Math.min(frameDelta, 0.1)
    const lid = nodes['Body1047']
    const nextLid = nodes['Body1049']
    const jar = nodes['Frasco_FINAL_ABSOLUTO_318_v5']
    const hookDistance = nodes['Body1050'].position.x
    const jarHeight = -jar.position.z

    const wasDone = lastState.current === MachineState.RETIRO
    const isDone = state === MachineState.RETIRO
    const isPushed = hardware?.cap === CapStatus.PUSHED
    lastState.current = state

    if (isCapping.current) {
      if ((wasDone && !isDone) || jarHeight > JAR_HAS_LEFT) isLeaving.current = true
    } else if ((isPushed && jarHeight < JAR_IS_DOWN) || (isDone && !wasDone)) {
      isCapping.current = true
    }

    const material = lidMaterial.current
    if (material) {
      material.opacity = moveTowards(
        material.opacity,
        isLeaving.current ? 0 : 1,
        FADE_SPEED * delta
      )
      if (isLeaving.current && material.opacity === 0) {
        // A new jar and a full stack
        isLeaving.current = isCapping.current = false
        slide.current = seat.current = stackDrop.current = 0
      }
    }

    if (isCapping.current) {
      slide.current = moveTowards(slide.current, HOLDER_TO_JAR, SLIDE_SPEED * delta)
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
    lid.position.y = -Math.max(slide.current, isCapping.current ? 0 : hookDistance)
    lid.position.z = seat.current + (isOverJar ? jar.position.z : 0)
    nextLid.position.z = stackDrop.current
  })

  return null
}
