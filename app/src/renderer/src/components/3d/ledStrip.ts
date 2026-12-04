import { LED_COUNT } from '@renderer/constants/settings'
import { LEDSettings } from '@renderer/types'
import * as THREE from 'three'

// The strip lies on the tray, just inside the walls of the cover.
// Millimetres, in the model's own space: Y up, the front faces +X.
const HEIGHT = 5
const CORNERS = [
  [44, 247],
  [44, -72],
  [-129, -72],
  [-129, 247],
].map(([x, z]) => new THREE.Vector3(x, HEIGHT, z))

export const LED_CENTRE = CORNERS[0].clone().add(CORNERS[2]).divideScalar(2)

export const LED_LOOP = new THREE.CurvePath<THREE.Vector3>()
CORNERS.forEach((corner, i) => LED_LOOP.add(new THREE.LineCurve3(corner, CORNERS[(i + 1) % 4])))

/** Evenly spaced, like on a real strip */
export const LED_POSITIONS = Array.from({ length: LED_COUNT }, (_, i) =>
  LED_LOOP.getPointAt(i / LED_COUNT)
)

/** The colour each LED shows, without the brightness. Black is off. */
export const ledColors = (led: LEDSettings): THREE.Color[] =>
  LED_POSITIONS.map((_, i) => {
    const { r, g, b } = led.colors[i] ?? { r: 0, g: 0, b: 0 }
    return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace)
  })
