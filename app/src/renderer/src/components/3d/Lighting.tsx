import { Environment, Lightformer } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import React, { useRef } from 'react'
import * as THREE from 'three'

const MACHINE: [number, number, number] = [2, 7.5, -7]
const LAMP: [number, number, number] = [9, 25, -14]

const LAMP_INTENSITY = 3.2
const FILL_INTENSITY = 0.6
const REFLECTION_INTENSITY = 0.55
/** How bright the lab is before a machine is connected */
const STANDBY_LEVEL = 0.8
const FADE_SPEED = 4

interface LightingProps {
  isConnected?: boolean
}

/** A lamp over the bench, a soft fill for the room, and panels for metal to reflect. */
export const Lighting: React.FC<LightingProps> = ({ isConnected = false }) => {
  const scene = useThree((state) => state.scene)
  const lampRef = useRef<THREE.SpotLight>(null)
  const fillRef = useRef<THREE.HemisphereLight>(null)
  const level = useRef(0)

  useFrame((_, delta) => {
    level.current = THREE.MathUtils.damp(
      level.current,
      isConnected ? 1 : STANDBY_LEVEL,
      FADE_SPEED,
      Math.min(delta, 0.1)
    )
    scene.environmentIntensity = REFLECTION_INTENSITY * level.current
    if (lampRef.current) lampRef.current.intensity = LAMP_INTENSITY * level.current
    if (fillRef.current) fillRef.current.intensity = FILL_INTENSITY * level.current
  })

  return (
    <>
      <hemisphereLight ref={fillRef} args={['#fbf8f3', '#6b6865', 0]} />

      <spotLight
        ref={lampRef}
        position={LAMP}
        // No decay: the cone's soft edge is what keeps the room darker than the bench
        args={['#fff4e6', 0, 0, 0.5, 0.9, 0]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      >
        <perspectiveCamera attach="shadow-camera" args={[60, 1, 5, 50]} />
        <object3D
          attach="target"
          position={MACHINE.map((value, axis) => value - LAMP[axis]) as typeof MACHINE}
        />
      </spotLight>

      {/* Drawn once into a reflection map. It is never visible itself. */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#50504e']} />
        <Lightformer form="rect" intensity={5} position={[0, 6, 0]} scale={[7, 7, 1]} />
        <Lightformer form="rect" intensity={3} position={[7, 2, -3]} scale={[2, 6, 1]} />
        <Lightformer form="rect" intensity={2} position={[2, 2, -8]} scale={[6, 3, 1]} />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#cfe4f2"
          position={[-7, 3, 4]}
          scale={[5, 4, 1]}
        />
      </Environment>
    </>
  )
}
