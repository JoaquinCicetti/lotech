import { LED_COUNT } from '@renderer/constants/settings'
import { useSettingsStore } from '@renderer/store/settingsStore'
import React, { useMemo } from 'react'
import * as THREE from 'three'

/** The lights float a little up and away from the strip, so they do not burn the cover */
const LIGHT_LIFT = 0.2
const LIGHT_OUT = 0.45
/** The loop runs along the top of the tray's rim, just outside the cover. In metres, like the model. */
const WIDTH = 0.227
const DEPTH = 0.347
/** One real light for this many LEDs is enough, and much cheaper to draw */
const LEDS_PER_LIGHT = 5

interface LEDStripVisualizationProps {
  /** Position offset to match the machine model */
  modelPosition: [number, number, number]
  /** Scale to match the machine model */
  modelScale: number
}

export const LEDStripVisualization: React.FC<LEDStripVisualizationProps> = (props) => {
  const { modelPosition, modelScale } = props
  const { led } = useSettingsStore()

  const { ledPositions, lightOffsets, wireGeometry } = useMemo(() => {
    const x = modelPosition[0] + 0.16 * modelScale
    const y = modelPosition[1] + 0.0312 * modelScale
    const z = modelPosition[2] + 0.02 * modelScale
    const halfWidth = (WIDTH * modelScale) / 2
    const halfDepth = (DEPTH * modelScale) / 2

    const loop = new THREE.CurvePath<THREE.Vector3>()
    const corners = [
      [-halfWidth, halfDepth],
      [halfWidth, halfDepth],
      [halfWidth, -halfDepth],
      [-halfWidth, -halfDepth],
    ].map(([dx, dz]) => new THREE.Vector3(x + dx, y, z + dz))
    corners.forEach((corner, i) => loop.add(new THREE.LineCurve3(corner, corners[(i + 1) % 4])))

    // Evenly spaced, like on a real strip
    const ledPositions = Array.from({ length: LED_COUNT }, (_, i) => loop.getPointAt(i / LED_COUNT))
    const centre = new THREE.Vector3(x, y, z)

    return {
      ledPositions,
      lightOffsets: ledPositions.map((position) =>
        position.clone().sub(centre).setLength(LIGHT_OUT).setY(LIGHT_LIFT)
      ),
      wireGeometry: new THREE.TubeGeometry(loop, 200, 0.01, 8, true),
    }
  }, [modelPosition, modelScale])

  // Calculate brightness multiplier (0-1 range from 0-255)
  const brightnessFactor = led.brightness / 255

  return (
    <group>
      {/* Wire/tube representing the LED strip */}
      <mesh>
        <primitive object={wireGeometry} attach="geometry" />
        <meshStandardMaterial
          color="#333333"
          emissive={'#111111'}
          roughness={0.5}
          metalness={0.8}
        />
      </mesh>

      {/* Individual LED lights */}
      {ledPositions.map((pos, index) => {
        const color = led.colors[index]
        if (!color) return null

        const ledColor = new THREE.Color(color.r / 255, color.g / 255, color.b / 255)

        // Only show light if LED has color and brightness > 0
        const isOn = brightnessFactor > 0 && (color.r > 0 || color.g > 0 || color.b > 0)

        return (
          <group key={index} position={pos}>
            <mesh>
              <sphereGeometry args={[0.03, 8, 8]} />
              {isOn ? (
                // Not tone mapped, so it looks like a light and not like a painted ball
                <meshBasicMaterial color={ledColor} toneMapped={false} />
              ) : (
                <meshStandardMaterial color="#1a1a1a" />
              )}
            </mesh>

            {isOn && index % LEDS_PER_LIGHT === 2 && (
              <pointLight
                args={[ledColor, brightnessFactor * 1.5, 4]}
                position={lightOffsets[index]}
              />
            )}
          </group>
        )
      })}
    </group>
  )
}
