import { useGLTF } from '@react-three/drei'
import type { SystemStatus } from '@renderer/types'
import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Group } from 'three'
import { MODEL_SCALE } from './animation/constants'
import { AnimationController } from './AnimationController'
import { Cover } from './Cover'
import { JarLids } from './JarLids'
import { LEDStripVisualization } from './LEDStripVisualization'
import { Solenoids } from './Solenoids'

// const MODEL_URL = '/model.glb'
const MODEL_URL = new URL('../../assets/model.glb', import.meta.url).href

interface MachineModelProps {
  systemStatus: SystemStatus
  elevatorIndicatorRef?: React.RefObject<THREE.Mesh | null>
  elevatorLightRef?: React.RefObject<THREE.PointLight | null>
  position?: [number, number, number]
}

export const MachineModel: React.FC<MachineModelProps> = (props) => {
  const { systemStatus, elevatorIndicatorRef, elevatorLightRef, position = [0, 1, 0] } = props
  const { scene, nodes } = useGLTF(MODEL_URL)
  const groupRef = useRef<Group>(null)

  const elevatorRef = useRef<THREE.Object3D>(null!)
  const containerRef = useRef<THREE.Object3D>(null!)

  const wheelRef = useRef<THREE.Object3D>(null!)
  const grinderRef = useRef<THREE.Object3D>(null!)
  const grinderKnifeRef = useRef<THREE.Object3D>(null!)
  const capperRef = useRef<THREE.Object3D>(null!)
  const solenoidRef = useRef<THREE.Object3D>(null!)
  const loadCellRef = useRef<THREE.Object3D>(null!)

  useEffect(() => {
    scene.traverse((part) => {
      part.castShadow = true
      part.receiveShadow = true
    })
  }, [scene])

  useEffect(() => {
    elevatorRef.current = nodes['Body3005']
    containerRef.current = nodes['Frasco_FINAL_ABSOLUTO_318_v5']
    wheelRef.current = nodes['Ruleta_Termoformada']
    grinderRef.current = nodes['Carcasa_Motor']
    grinderKnifeRef.current = nodes['Body1017']
    capperRef.current = nodes['Body1048']
    solenoidRef.current = nodes['Body1020']
    loadCellRef.current = nodes['Body1051']
  }, [nodes])

  return (
    <group ref={groupRef} position={position}>
      <primitive object={scene} scale={MODEL_SCALE} />
      <Cover />
      <LEDStripVisualization />
      <Solenoids nodes={nodes} hardware={systemStatus.hardware} />
      <JarLids nodes={nodes} systemStatus={systemStatus} />
      <AnimationController
        systemStatus={systemStatus}
        elevatorRef={elevatorRef}
        containerRef={containerRef}
        wheelRef={wheelRef}
        grinderRef={grinderRef}
        grinderKnifeRef={grinderKnifeRef}
        capperRef={capperRef}
        solenoidRef={solenoidRef}
        loadCellRef={loadCellRef}
        elevatorIndicatorRef={elevatorIndicatorRef}
        elevatorLightRef={elevatorLightRef}
      />
    </group>
  )
}

// Preload the model
useGLTF.preload(MODEL_URL)
