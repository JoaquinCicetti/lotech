import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { THREE_COLORS } from '@renderer/constants/theme'
import { useControllerStateStore } from '@renderer/store/controllerStateStore'
import React, { useState } from 'react'
import * as THREE from 'three'
import { ELEVATOR_MAX_HEIGHT, ELEVATOR_UNITS_TO_SCENE } from './animation/constants'

interface ElevatorIndicatorsProps {
  /** Position offset to match the machine model */
  modelPosition: [number, number, number]
  /** Scale to match the machine model */
  modelScale: number
  /** Refs for AnimationController to animate */
  sphereRef: React.RefObject<THREE.Mesh | null>
  lightRef: React.RefObject<THREE.PointLight | null>
}

export const ElevatorIndicators: React.FC<ElevatorIndicatorsProps> = (props) => {
  const { modelPosition, modelScale, sphereRef, lightRef } = props

  // Get sensor data
  const { sensorReadings } = useControllerStateStore()
  const proximityDistance = sensorReadings.proximityDistance

  const [cardY, setCardY] = useState(modelPosition[1])

  // Keep the card next to the sphere
  useFrame(() => {
    // Update card Y position to match sphere (update state for Html to re-render)
    if (sphereRef.current) {
      const newCardY = baseY + sphereRef.current.position.y
      setCardY(newCardY)
    }
  })

  // Calculate positions relative to the machine model
  // Offset to the side of the elevator so indicators are visible
  const indicatorX = modelPosition[0] + 0.2 * modelScale
  const indicatorZ = modelPosition[2]

  // Top and bottom positions match the actual elevator range
  const baseY = modelPosition[1]
  const elevatorRange = ELEVATOR_MAX_HEIGHT * ELEVATOR_UNITS_TO_SCENE
  const bottomY = baseY
  const topY = baseY + elevatorRange

  // Popover offset
  const popoverOffset = 0.5
  const cardPosition: [number, number, number] = [indicatorX, cardY + popoverOffset, indicatorZ]

  return (
    <group>
      {/* Moving sphere indicator - AnimationController animates sphereRef.position.y */}
      <group position={[indicatorX, baseY, indicatorZ]}>
        <mesh ref={sphereRef}>
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshStandardMaterial
            color={THREE_COLORS.indicators.inactive}
            emissive={THREE_COLORS.indicators.inactive}
            emissiveIntensity={0.01}
          />
        </mesh>
        <pointLight ref={lightRef} color={THREE_COLORS.indicators.active} intensity={0} />
      </group>

      {/* Popover card - positioned absolutely, updated every frame via state */}
      <Html position={cardPosition} center distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <div className="bg-background/80 border-border flex items-center gap-1.5 rounded-md border px-2 py-1 shadow-md backdrop-blur-sm">
          <span className="font-mono text-2xl font-semibold">{Math.round(proximityDistance)}</span>
          <span className="text-muted-foreground text-xl">mm</span>
        </div>
      </Html>

      {/* Vertical line showing elevator travel path */}
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[
              new Float32Array([indicatorX, bottomY, indicatorZ, indicatorX, topY, indicatorZ]),
              3,
            ]}
          />
        </bufferGeometry>
        <lineBasicMaterial color={THREE_COLORS.indicators.path} opacity={0.3} transparent />
      </line>

      {/* Top marker */}
      <mesh position={[indicatorX, topY, indicatorZ]}>
        <boxGeometry args={[0.05, 0.02, 0.05]} />
        <meshStandardMaterial color={THREE_COLORS.indicators.path} />
      </mesh>

      {/* Bottom marker */}
      <mesh position={[indicatorX, bottomY, indicatorZ]}>
        <boxGeometry args={[0.05, 0.02, 0.05]} />
        <meshStandardMaterial color={THREE_COLORS.indicators.path} />
      </mesh>
    </group>
  )
}
