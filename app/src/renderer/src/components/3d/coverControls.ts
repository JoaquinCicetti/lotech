import * as THREE from 'three'
import { extrude, Point, rectangle, rounded } from './coverGeometry'

// The controls on the visor: a white plate with a small screen, the start and pause button, and
// the emergency stop on its round end. Millimetres: x to the right, y up and z towards the viewer.

const RADIUS = 20.5
/** From the left end to the middle of the emergency stop */
const LENGTH = 92
const THICKNESS = 3
const SCREEN = { left: 13, width: 24, height: 17 }
const BUTTON = { left: 43, size: 20 }
const PIXELS = 24 // per mm
const BLUE = '#1a4f92'

export interface ScreenText {
  title: string
  value: string
}

export type CoverButton = 'run' | 'stop'

/** Where to press, in the plane of the controls. Larger than what is drawn, for fingers. */
export const BUTTON_AREAS: Record<CoverButton, { x: number; radius: number }> = {
  run: { x: BUTTON.left + BUTTON.size / 2, radius: 13 },
  stop: { x: LENGTH, radius: 19.5 },
}
export const BUTTON_HEIGHT = 10
const TRAVEL: Record<CoverButton, number> = { run: 0.6, stop: 2.6 }

export interface Controls {
  group: THREE.Group
  /** The solid parts, which the cover has to fade as one surface with itself */
  solids: THREE.Mesh[]
  materials: THREE.Material[]
  setScreen: (text: ScreenText) => void
  setPressed: (button: CoverButton, isPressed: boolean) => void
  setHovered: (button: CoverButton | null) => void
}

/** The origin is the middle of the left end of the plate, on its back */
export function createControls(): Controls {
  const white = new THREE.MeshStandardMaterial({ color: '#f1f1ef', roughness: 0.6 })
  const red = new THREE.MeshStandardMaterial({ color: '#c8202c', roughness: 0.45 })
  const black = new THREE.MeshStandardMaterial({ color: '#0b0f13', roughness: 0.25 })
  const blue = new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.5 })

  const group = new THREE.Group()
  group.name = 'shell_controls'
  const solids: THREE.Mesh[] = []
  const buttons = { run: new THREE.Group(), stop: new THREE.Group() }
  group.add(buttons.run, buttons.stop)
  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    parent: THREE.Group = group
  ): void => {
    const mesh = new THREE.Mesh(geometry, material)
    solids.push(mesh)
    parent.add(mesh)
  }

  add(extrude(plate(), [], 0, THICKNESS, 0.8), white)

  const { left, width, height } = SCREEN
  const frame = rectangle(left - 1, -height / 2 - 1, left + width + 1, height / 2 + 1)
  add(extrude(rounded(frame, 1), [], THICKNESS - 0.5, THICKNESS + 0.3), black)
  const canvas = document.createElement('canvas')
  canvas.width = width * PIXELS
  canvas.height = height * PIXELS
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const lit = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  add(new THREE.PlaneGeometry(width, height).translate(left + width / 2, 0, THICKNESS + 0.6), lit)

  const half = BUTTON.size / 2
  const middle = BUTTON.left + half
  const square = (size: number): Point[] =>
    rounded(rectangle(middle - size, -size, middle + size, size), 4)
  const mark = (points: Point[]): void =>
    add(extrude(points, [], THICKNESS, THICKNESS + 0.9), blue, buttons.run)
  add(
    extrude(square(half), [square(half - 1.4)], THICKNESS - 0.5, THICKNESS + 0.9),
    blue,
    buttons.run
  )
  mark([
    [middle - 6, -5],
    [middle + 0.5, 0],
    [middle - 6, 5],
  ])
  mark(rectangle(middle + 2, -5, middle + 3.4, 5))
  mark(rectangle(middle + 5, -5, middle + 6.4, 5))

  // A red ring and a red middle, with white between them
  const disc = (radius: number, from: number, to: number): THREE.BufferGeometry =>
    new THREE.CylinderGeometry(radius - 0.4, radius, to - from, 56)
      .rotateX(Math.PI / 2)
      .translate(LENGTH, 0, (from + to) / 2)
  add(disc(17, THICKNESS - 0.5, THICKNESS + 4), red, buttons.stop)
  add(disc(14.6, THICKNESS + 3, THICKNESS + 4.4), white, buttons.stop)
  add(disc(8, THICKNESS + 4, THICKNESS + 5.2), red, buttons.stop)

  return {
    group,
    solids,
    materials: [white, red, black, blue, lit],
    setScreen(text) {
      drawScreen(canvas, text)
      texture.needsUpdate = true
    },
    setPressed(button, isPressed) {
      buttons[button].position.z = isPressed ? -TRAVEL[button] : 0
    },
    setHovered(button) {
      blue.emissive.set(button === 'run' ? '#1f7fd0' : '#000000')
      red.emissive.set(button === 'stop' ? '#7a0d14' : '#000000')
    },
  }
}

/** Almost square on the left, half a circle around the emergency stop on the right */
function plate(): Point[] {
  const corner = 4
  return new THREE.Shape()
    .moveTo(corner, -RADIUS)
    .lineTo(LENGTH, -RADIUS)
    .absarc(LENGTH, 0, RADIUS, -Math.PI / 2, Math.PI / 2, false)
    .lineTo(corner, RADIUS)
    .quadraticCurveTo(0, RADIUS, 0, RADIUS - corner)
    .lineTo(0, corner - RADIUS)
    .quadraticCurveTo(0, -RADIUS, corner, -RADIUS)
    .getPoints(24)
    .slice(0, -1)
    .map(({ x, y }): Point => [x, y])
}

function drawScreen(canvas: HTMLCanvasElement, { title, value }: ScreenText): void {
  const context = canvas.getContext('2d')!
  const { width, height } = canvas
  context.fillStyle = '#05090d'
  context.fillRect(0, 0, width, height)
  context.textAlign = 'center'
  const write = (text: string, y: number, size: number, weight: number, color: string): void => {
    context.font = `${weight} ${size}px system-ui, sans-serif`
    const fitted = Math.min(size, (size * width * 0.9) / context.measureText(text).width)
    context.font = `${weight} ${fitted}px system-ui, sans-serif`
    context.fillStyle = color
    context.fillText(text, width / 2, y)
  }
  write(title, height * 0.3, height * 0.24, 600, '#7fd0f5')
  write(value, height * 0.82, height * 0.5, 700, '#ffffff')
}
