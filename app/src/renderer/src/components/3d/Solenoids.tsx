import { createPortal, useFrame } from '@react-three/fiber'
import { CapStatus, TransferStatus } from '@renderer/serial/commands'
import type { SystemStatus } from '@renderer/types'
import React, { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

const STROKE_MM = 20
// The coil snaps the plunger out and a weaker spring brings it back
const PUSH_DAMPING = 30
const RETURN_DAMPING = 15

// The model has the coil body and the plunger as one mesh, in centimetres, pushing
// towards +X. Everything behind this plane is the plunger.
const BODY_BACK = -1.9
const BODY_FRONT = 1.1
const AXIS_Y = -10
const AXIS_Z = -0.72
const ROD_RADIUS = 0.29

interface SolenoidsProps {
  nodes: Record<string, THREE.Object3D>
  hardware: SystemStatus['hardware']
}

/** Gives the two solenoids a plunger that moves when the controller powers them. */
export const Solenoids: React.FC<SolenoidsProps> = (props) => {
  const { nodes, hardware } = props

  return (
    <>
      {/* Sweeps the pill off the scale plate, into the slide */}
      <Solenoid
        body={nodes['Body1020'] as THREE.Mesh}
        isPowered={hardware?.transfer === TransferStatus.OPEN}
        reach={1.6}
        hasHead
      />
      {/* Carries the hook that pushes the bottom lid out of the stack */}
      <Solenoid
        body={nodes['Body1048'] as THREE.Mesh}
        isPowered={hardware?.cap === CapStatus.PUSHED}
        reach={0.1}
        onMove={(distance) => {
          nodes['Body1050'].position.x = distance
          nodes['Body1047'].position.y = -distance
        }}
      />
    </>
  )
}

interface SolenoidProps {
  body: THREE.Mesh
  isPowered: boolean
  /** How far the plunger sticks out of the front at rest, in cm */
  reach: number
  hasHead?: boolean
  /** Moves whatever is attached to the plunger. Distance in mm. */
  onMove?: (distance: number) => void
}

const Solenoid: React.FC<SolenoidProps> = (props) => {
  const { body, isPowered, reach, hasHead = false, onMove } = props
  const plungerRef = useRef<THREE.Group>(null)
  const distance = useRef(0)
  const { coil, rod } = useMemo(() => splitSolenoid(body), [body])

  useLayoutEffect(() => {
    body.geometry = coil
  }, [body, coil])

  useFrame((_, delta) => {
    distance.current = THREE.MathUtils.damp(
      distance.current,
      isPowered ? STROKE_MM : 0,
      isPowered ? PUSH_DAMPING : RETURN_DAMPING,
      Math.min(delta, 0.1)
    )
    if (plungerRef.current) plungerRef.current.position.x = distance.current / 10
    onMove?.(distance.current)
  })

  const front = BODY_FRONT + reach
  const steel = <meshStandardMaterial color="#d4d7da" metalness={0.5} roughness={0.3} />

  return createPortal(
    <group ref={plungerRef}>
      <mesh>
        <primitive object={rod} attach="geometry" />
        {steel}
      </mesh>
      {/* Continues the rod through the coil and out of the front */}
      <mesh position={[(BODY_BACK + front) / 2, AXIS_Y, AXIS_Z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[ROD_RADIUS, ROD_RADIUS, front - BODY_BACK, 24]} />
        {steel}
      </mesh>
      {hasHead && (
        <mesh position={[front, AXIS_Y, AXIS_Z + 0.1]}>
          <boxGeometry args={[0.25, 1.2, 0.8]} />
          {steel}
        </mesh>
      )}
    </group>,
    body
  )
}

const splitCache = new WeakMap<
  THREE.Mesh,
  { coil: THREE.BufferGeometry; rod: THREE.BufferGeometry }
>()

/** Cuts the mesh at the back of the coil. Cached, because it replaces the original. */
function splitSolenoid(body: THREE.Mesh): {
  coil: THREE.BufferGeometry
  rod: THREE.BufferGeometry
} {
  const cached = splitCache.get(body)
  if (cached) return cached

  const source = body.geometry
  const positions = source.getAttribute('position')
  const index = source.getIndex()!
  const coilIndex: number[] = []
  const rodIndex: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    const isRod = triangle.some((vertex) => positions.getX(vertex) < BODY_BACK - 0.001)
    ;(isRod ? rodIndex : coilIndex).push(...triangle)
  }

  const withIndex = (indices: number[]): THREE.BufferGeometry => {
    const geometry = source.clone()
    geometry.setIndex(indices)
    return geometry
  }
  const parts = { coil: withIndex(coilIndex), rod: withIndex(rodIndex) }
  splitCache.set(body, parts)
  return parts
}
