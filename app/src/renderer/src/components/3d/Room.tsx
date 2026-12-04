import { Instance, Instances } from '@react-three/drei'
import React from 'react'

// One scene unit is 1/15 m. The machine stands around x 1.4, z -6.2.
export const FLOOR_Y = -6.7
const CENTER: [number, number] = [2, -7.5]
const SIZE = 48 // 3.2 m. The camera can be 20 units away, and has to stay inside.
const HEIGHT = 36
const BAND_HEIGHT = 16

const BACK = -SIZE / 2
const COUNTER = { depth: 8, height: 13, length: 44, doors: 6 }
const SHELF = { depth: 4, y: 21.5, length: 30 }

const WALLS: { position: [number, number]; rotation: number }[] = [
  { position: [BACK, 0], rotation: Math.PI / 2 },
  { position: [-BACK, 0], rotation: -Math.PI / 2 },
  { position: [0, BACK], rotation: 0 },
  { position: [0, -BACK], rotation: Math.PI },
]

const LIGHT_PANELS: [number, number][] = [
  [-10, -12],
  [-10, 12],
  [10, -12],
  [10, 12],
]

const FLOOR_MARK = { width: 14, length: 19, line: 0.6 }

const JARS = Array.from({ length: 9 }, (_, i) => -12 + i * 3)

/** A plain lab, muted so that the machine stands out. */
export const Room: React.FC = () => {
  return (
    <group position={[CENTER[0], FLOOR_Y, CENTER[1]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial color="#5a6267" roughness={0.6} />
      </mesh>
      <FloorMark />

      {WALLS.map(({ position: [x, z], rotation }) => (
        <group key={`${x},${z}`} position={[x, 0, z]} rotation={[0, rotation, 0]}>
          <mesh position={[0, HEIGHT / 2, 0]}>
            <planeGeometry args={[SIZE, HEIGHT]} />
            <meshStandardMaterial color="#7f878c" roughness={0.95} />
          </mesh>
          <mesh position={[0, BAND_HEIGHT / 2, 0.05]}>
            <planeGeometry args={[SIZE, BAND_HEIGHT]} />
            <meshStandardMaterial color="#4b555c" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.6, 0.15]}>
            <boxGeometry args={[SIZE, 1.2, 0.3]} />
            <meshStandardMaterial color="#2b3135" roughness={0.7} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial color="#7f878c" roughness={1} />
      </mesh>
      {LIGHT_PANELS.map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, HEIGHT - 0.1, z]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9, 9]} />
          <meshBasicMaterial color="#f4f8fa" />
        </mesh>
      ))}

      <Counter />
      <Shelf />
    </group>
  )
}

/** The marked floor area people keep clear of, as in a real workshop. */
const FloorMark: React.FC = () => {
  const { width, length, line } = FLOOR_MARK
  const sides: [x: number, z: number, w: number, l: number][] = [
    [-width / 2, 0, line, length + line],
    [width / 2, 0, line, length + line],
    [0, -length / 2, width - line, line],
    [0, length / 2, width - line, line],
  ]
  return (
    <group position={[-0.6, 0.03, 1.3]}>
      {sides.map(([x, z, w, l]) => (
        <mesh key={`${x},${z}`} position={[x, 0, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[w, l]} />
          <meshStandardMaterial color="#a88a2c" roughness={0.7} />
        </mesh>
      ))}
    </group>
  )
}

const Counter: React.FC = () => {
  const { depth, height, length, doors } = COUNTER
  const doorWidth = length / doors
  return (
    <group position={[BACK + depth / 2, 0, 0]}>
      <mesh position={[-0.3, height / 2, 0]}>
        <boxGeometry args={[depth - 0.6, height, length]} />
        <meshStandardMaterial color="#2b3135" roughness={0.7} />
      </mesh>
      <mesh position={[0.1, height + 0.3, 0]}>
        <boxGeometry args={[depth + 0.4, 0.6, length + 0.4]} />
        <meshStandardMaterial color="#aab1b5" roughness={0.35} metalness={0.8} />
      </mesh>
      {Array.from({ length: doors }, (_, i) => (
        <group key={i} position={[depth / 2 - 0.5, 0, (i - (doors - 1) / 2) * doorWidth]}>
          <mesh position={[0, height / 2 + 0.6, 0]}>
            <boxGeometry args={[0.4, height - 1.8, doorWidth - 0.25]} />
            <meshStandardMaterial color="#626c72" roughness={0.6} />
          </mesh>
          <mesh position={[0.4, height - 1.6, 0]}>
            <boxGeometry args={[0.25, 0.25, 2.6]} />
            <meshStandardMaterial color="#c8ced1" roughness={0.3} metalness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

const Shelf: React.FC = () => {
  const { depth, y, length } = SHELF
  return (
    <group position={[BACK + depth / 2, y, 0]}>
      <mesh>
        <boxGeometry args={[depth, 0.4, length]} />
        <meshStandardMaterial color="#8b9398" roughness={0.5} />
      </mesh>
      <Instances limit={JARS.length}>
        <cylinderGeometry args={[0.85, 0.85, 2.2, 24]} />
        <meshStandardMaterial color="#5c4029" roughness={0.5} />
        {JARS.map((z) => (
          <Instance key={z} position={[0, 1.3, z]} />
        ))}
      </Instances>
      <Instances limit={JARS.length}>
        <cylinderGeometry args={[0.9, 0.9, 0.5, 24]} />
        <meshStandardMaterial color="#a9b0b4" roughness={0.6} />
        {JARS.map((z) => (
          <Instance key={z} position={[0, 2.6, z]} />
        ))}
      </Instances>
    </group>
  )
}
