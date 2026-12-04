import React from 'react'
import { FLOOR_Y } from './Room'

// The machine's rubber feet reach y = 6.67 and it is centred around x 1.4, z -6.2.
const TOP_Y = 6.66
const CENTER: [number, number] = [1.4, -6.2]
const WIDTH = 11 // along z
const DEPTH = 6.5 // along x
const TOP_THICKNESS = 0.3
const MAT_THICKNESS = 0.04
const LEG_HEIGHT = TOP_Y - MAT_THICKNESS - TOP_THICKNESS - FLOOR_Y
const LEG_SIZE = 0.5

const LEG_OFFSETS: [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]

/** A plain bench with a rubber mat for the machine to stand on. */
export const Workbench: React.FC = () => {
  return (
    <group position={[CENTER[0], TOP_Y, CENTER[1]]}>
      <mesh position={[0, -MAT_THICKNESS / 2, 0]} receiveShadow>
        <boxGeometry args={[4.6, MAT_THICKNESS, 6.6]} />
        <meshStandardMaterial color="#15181b" roughness={0.95} />
      </mesh>
      <mesh position={[0, -MAT_THICKNESS - TOP_THICKNESS / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[DEPTH, TOP_THICKNESS, WIDTH]} />
        <meshStandardMaterial color="#4c5053" roughness={0.45} />
      </mesh>
      {LEG_OFFSETS.map(([x, z]) => (
        <mesh
          key={`${x},${z}`}
          castShadow
          position={[
            x * (DEPTH / 2 - LEG_SIZE),
            -MAT_THICKNESS - TOP_THICKNESS - LEG_HEIGHT / 2,
            z * (WIDTH / 2 - LEG_SIZE),
          ]}
        >
          <boxGeometry args={[LEG_SIZE, LEG_HEIGHT, LEG_SIZE]} />
          <meshStandardMaterial color="#3d444a" roughness={0.5} metalness={0.2} />
        </mesh>
      ))}
    </group>
  )
}
