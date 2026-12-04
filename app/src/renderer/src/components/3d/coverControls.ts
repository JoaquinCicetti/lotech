import * as THREE from 'three'

// The control module of the cover: a bar with the screen on its left end and the emergency
// stop on its round right end. Millimetres, seen from the front: u to the right, v up, and
// the thickness along +X, which is towards the viewer.

const HEIGHT = 37
const RADIUS = HEIGHT / 2
/** From the left end to the middle of the emergency stop */
const LENGTH = 90
const THICKNESS = 13
const TILT = THREE.MathUtils.degToRad(12)
/** The collar is 1.3 times as high as the bar, so it bulges out above and below */
const COLLAR = RADIUS * 1.3
const SCREEN = { left: 6, width: 56, height: 27 }
const PIXELS = 12 // per mm

export interface ScreenText {
  title: string
  value: string
  note: string
}

export interface Controls {
  group: THREE.Group
  /** The solid parts, which the cover has to fade as one surface with itself */
  solids: THREE.Mesh[]
  materials: THREE.Material[]
  setScreen: (text: ScreenText) => void
}

/** The origin is the bottom left corner of the back of the bar */
export function createControls(): Controls {
  const white = new THREE.MeshPhysicalMaterial({
    color: '#d3dbe0',
    roughness: 0.38,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
  })
  const yellow = new THREE.MeshStandardMaterial({ color: '#e8b400', roughness: 0.5 })
  const red = new THREE.MeshPhysicalMaterial({ color: '#c01420', roughness: 0.35, clearcoat: 0.4 })
  const bezel = new THREE.MeshStandardMaterial({ color: '#0b0f13', roughness: 0.25 })

  const group = new THREE.Group()
  group.name = 'shell_controls'
  group.rotation.x = TILT

  const solids: THREE.Mesh[] = []
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material): void => {
    const mesh = new THREE.Mesh(geometry, material)
    solids.push(mesh)
    group.add(mesh)
  }

  const bevel = 2
  add(
    raise(lozenge(), bevel, {
      depth: THICKNESS - bevel * 2,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 5,
    }),
    white
  )
  // The back plate bends back into the pocket along the top
  add(new THREE.BoxGeometry(17, 3, LENGTH - 12).translate(-6.5, HEIGHT - 1.6, -LENGTH / 2), white)

  // A face that turns with the bar, at a distance from its middle line
  const onStop = (geometry: THREE.BufferGeometry, from: number): THREE.BufferGeometry =>
    geometry.rotateZ(-Math.PI / 2).translate(from, RADIUS, -LENGTH)
  const turned = (profile: [radius: number, height: number][]): THREE.BufferGeometry =>
    new THREE.LatheGeometry(
      profile.map(([radius, height]) => new THREE.Vector2(radius, height)),
      64
    )
  add(
    onStop(
      turned([
        [0, -1],
        [COLLAR - 1.5, -1],
        [COLLAR, 0.5],
        [COLLAR, THICKNESS - 2],
        [COLLAR - 0.6, THICKNESS - 0.6],
        [COLLAR - 2, THICKNESS],
        [0, THICKNESS],
      ]),
      0
    ),
    white
  )
  add(
    onStop(
      turned([
        [COLLAR - 3, -0.5],
        [COLLAR - 3, 0.6],
        [COLLAR - 3.6, 1],
        [0, 1],
      ]),
      THICKNESS
    ),
    yellow
  )
  add(
    onStop(
      turned([
        [9, 0],
        [9, 3],
        [13.5, 4],
        [14.5, 5.5],
        [14.5, 7.5],
        [13.6, 9],
        [10.5, 10.2],
        [5.5, 10.9],
        [0, 11],
      ]),
      THICKNESS + 1
    ),
    red
  )

  const middle = -(SCREEN.left + SCREEN.width / 2)
  add(
    raise(
      rounded(SCREEN.left - 2, RADIUS - SCREEN.height / 2 - 2, SCREEN.width + 4, SCREEN.height + 4),
      THICKNESS - 0.5,
      { depth: 1, bevelEnabled: false }
    ),
    bezel
  )
  const canvas = document.createElement('canvas')
  canvas.width = SCREEN.width * PIXELS
  canvas.height = SCREEN.height * PIXELS
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const lit = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  add(
    new THREE.PlaneGeometry(SCREEN.width, SCREEN.height)
      .rotateY(Math.PI / 2)
      .translate(THICKNESS + 0.8, RADIUS, middle),
    lit
  )

  return {
    group,
    solids,
    materials: [white, yellow, red, bezel, lit],
    setScreen(text) {
      drawScreen(canvas, text)
      texture.needsUpdate = true
    },
  }
}

/** Extrudes a shape drawn in u and v towards the viewer */
function raise(
  shape: THREE.Shape,
  from: number,
  options: THREE.ExtrudeGeometryOptions
): THREE.BufferGeometry {
  return new THREE.ExtrudeGeometry(shape, { curveSegments: 32, ...options })
    .rotateY(Math.PI / 2)
    .translate(from, 0, 0)
}

/** Almost square on the left, half a circle around the emergency stop on the right */
function lozenge(): THREE.Shape {
  const corner = 5
  return new THREE.Shape()
    .moveTo(corner, 0)
    .lineTo(LENGTH, 0)
    .absarc(LENGTH, RADIUS, RADIUS, -Math.PI / 2, Math.PI / 2, false)
    .lineTo(corner, HEIGHT)
    .quadraticCurveTo(0, HEIGHT, 0, HEIGHT - corner)
    .lineTo(0, corner)
    .quadraticCurveTo(0, 0, corner, 0)
}

function rounded(u: number, v: number, width: number, height: number): THREE.Shape {
  const r = 2.5
  return new THREE.Shape()
    .moveTo(u + r, v)
    .lineTo(u + width - r, v)
    .quadraticCurveTo(u + width, v, u + width, v + r)
    .lineTo(u + width, v + height - r)
    .quadraticCurveTo(u + width, v + height, u + width - r, v + height)
    .lineTo(u + r, v + height)
    .quadraticCurveTo(u, v + height, u, v + height - r)
    .lineTo(u, v + r)
    .quadraticCurveTo(u, v, u + r, v)
}

function drawScreen(canvas: HTMLCanvasElement, { title, value, note }: ScreenText): void {
  const context = canvas.getContext('2d')!
  const { width, height } = canvas
  const margin = width * 0.06
  const write = (text: string, y: number, size: number, weight: number, color: string): void => {
    context.font = `${weight} ${size}px system-ui, sans-serif`
    const room = width - margin * 2
    const fitted = Math.min(size, (size * room) / context.measureText(text).width)
    context.font = `${weight} ${fitted}px system-ui, sans-serif`
    context.fillStyle = color
    context.fillText(text, margin, y)
  }
  context.fillStyle = '#071a28'
  context.fillRect(0, 0, width, height)
  write(title, height * 0.27, height * 0.2, 600, '#7fd0f5')
  write(value, height * 0.68, height * 0.4, 700, '#ffffff')
  write(note, height * 0.9, height * 0.15, 500, '#a9c3d2')
}
