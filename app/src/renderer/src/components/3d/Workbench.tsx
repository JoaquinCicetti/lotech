import React from 'react'

// The machine's rubber feet reach y = 6.67 and it is centred around x 1.4, z -6.2.
const TOP_Y = 6.66
const CENTER: [number, number] = [1.4, -6.2]
const WIDTH = 11 // along z
const DEPTH = 6.5 // along x
const TOP_THICKNESS = 0.3
const LEG_HEIGHT = 8
const LEG_SIZE = 0.35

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
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[4.6, 0.04, 6.6]} />
        <meshStandardMaterial color="#1b2530" roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.04 - TOP_THICKNESS / 2, 0]}>
        <boxGeometry args={[DEPTH, TOP_THICKNESS, WIDTH]} />
        <meshStandardMaterial color="#8a6a48" roughness={0.7} />
      </mesh>
      {LEG_OFFSETS.map(([x, z]) => (
        <mesh
          key={`${x},${z}`}
          position={[
            x * (DEPTH / 2 - LEG_SIZE),
            -0.04 - TOP_THICKNESS - LEG_HEIGHT / 2,
            z * (WIDTH / 2 - LEG_SIZE),
          ]}
        >
          <boxGeometry args={[LEG_SIZE, LEG_HEIGHT, LEG_SIZE]} />
          <meshStandardMaterial color="#2a3038" roughness={0.4} metalness={0.6} />
        </mesh>
      ))}
    </group>
  )
}
