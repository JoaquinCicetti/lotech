import { useSettingsStore } from '@renderer/store/settingsStore'
import React, { useMemo } from 'react'
import * as THREE from 'three'
import { ELEVATOR_UNITS_TO_SCENE } from './animation/constants'
import { LED_CENTRE, LED_LOOP, LED_POSITIONS, ledColors } from './ledStrip'

/** One real light for this many LEDs is enough, and much cheaper to draw */
const LEDS_PER_LIGHT = 5
/** The lights float a little up and inwards, so they do not burn the tray. In mm. */
const LIGHT_LIFT = 30
const LIGHT_IN = 18
const LIGHT_POSITIONS = LED_POSITIONS.map((position) =>
  LED_CENTRE.clone().sub(position).setLength(LIGHT_IN).setY(LIGHT_LIFT).add(position)
)

/** The LED strip. Goes inside the machine's group. The cover spreads its light: see Cover. */
export const LEDStripVisualization: React.FC = () => {
  const led = useSettingsStore((state) => state.led)
  const colors = useMemo(() => ledColors(led), [led])
  const wireGeometry = useMemo(() => new THREE.TubeGeometry(LED_LOOP, 200, 0.7, 8, true), [])
  const brightness = led.brightness / 255

  return (
    <group scale={ELEVATOR_UNITS_TO_SCENE}>
      <mesh>
        <primitive object={wireGeometry} attach="geometry" />
        <meshStandardMaterial color="#333333" emissive="#111111" roughness={0.5} metalness={0.8} />
      </mesh>

      {colors.map((color, index) => {
        const isOn = brightness > 0 && color.getHex() !== 0
        return (
          <React.Fragment key={index}>
            <mesh position={LED_POSITIONS[index]}>
              <sphereGeometry args={[2, 8, 8]} />
              {isOn ? (
                // Not tone mapped, so it looks like a light and not like a painted ball
                <meshBasicMaterial color={color} toneMapped={false} />
              ) : (
                <meshStandardMaterial color="#1a1a1a" />
              )}
            </mesh>
            {isOn && index % LEDS_PER_LIGHT === 2 && (
              <pointLight args={[color, brightness * 3, 4]} position={LIGHT_POSITIONS[index]} />
            )}
          </React.Fragment>
        )
      })}
    </group>
  )
}
