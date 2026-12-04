import { Loader } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { SCENE_COLORS } from '@renderer/constants/theme'
import React, { Suspense, useRef, useState } from 'react'
import * as THREE from 'three'
import { SystemStatus } from '../../types'
import { Background360 } from './Background360'
import { CameraController } from './CameraController'
import { ElevatorIndicators } from './ElevatorIndicators'
import { FloatingCards } from './FloatingCards'
import { LEDStripVisualization } from './LEDStripVisualization'
import { Lighting } from './Lighting'
import { MachineModel } from './MachineModel'
import { Workbench } from './Workbench'

function hasWebGL(): boolean {
  return document.createElement('canvas').getContext('webgl2') !== null
}

interface Scene3DProps {
  systemStatus: SystemStatus
  isConnected?: boolean
}

export const Scene3D: React.FC<Scene3DProps> = (props) => {
  const { systemStatus, isConnected = false } = props

  // Refs for elevator indicator - shared between AnimationController and ElevatorIndicators
  const elevatorIndicatorRef = useRef<THREE.Mesh>(null)
  const elevatorLightRef = useRef<THREE.PointLight>(null)

  const [canRender] = useState(hasWebGL)

  if (!canRender) {
    return (
      <div className="text-muted-foreground flex h-dvh items-center justify-center p-8 text-center">
        No se puede mostrar la vista 3D: WebGL no está disponible. Los controles funcionan igual.
      </div>
    )
  }

  return (
    <div
      className="relative z-10 h-dvh w-full overflow-hidden rounded-lg"
      style={{
        background: SCENE_COLORS.background.gradient.from, // Simple fallback color
      }}
    >
      <Canvas
        camera={{ fov: 50, position: [9, 11, -15] }}
        gl={{
          antialias: false,
          powerPreference: 'high-performance',
          alpha: false,
          stencil: false,
          depth: true,
        }}
        dpr={[1, 1.5]} // Limit pixel ratio for performance
        performance={{ min: 0.5 }} // Auto-adjust on low FPS
      >
        <Suspense fallback={null}>
          <CameraController autoRotate={false} />

          {/* 360 Background */}
          <Background360 />

          {/* Lighting */}
          <Lighting isConnected={isConnected} />

          <Workbench />

          <MachineModel
            systemStatus={systemStatus}
            elevatorIndicatorRef={elevatorIndicatorRef}
            elevatorLightRef={elevatorLightRef}
            position={[2, 6.8, -7.5]}
          />

          {/* Elevator position and sensor indicators */}
          <ElevatorIndicators
            modelPosition={[-1, 7.17, -8.5]}
            modelScale={15}
            sphereRef={elevatorIndicatorRef}
            lightRef={elevatorLightRef}
          />

          {/* 3D Floating Cards */}
          <FloatingCards modelPosition={[-1.5, 6.5, -6.5]} modelScale={15} />

          {/* LED Strip around machine */}
          <LEDStripVisualization modelPosition={[-1.05, 6.55, -6.5]} modelScale={15} />
        </Suspense>
      </Canvas>

      <Loader
        containerStyles={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
        }}
        innerStyles={{
          backgroundColor: 'hsl(var(--primary))',
          width: '100px',
          height: '4px',
        }}
        barStyles={{
          backgroundColor: 'hsl(var(--primary))',
          height: '100%',
        }}
        dataStyles={{
          color: 'hsl(var(--foreground))',
          fontSize: '14px',
          fontFamily: 'monospace',
        }}
      />
    </div>
  )
}
