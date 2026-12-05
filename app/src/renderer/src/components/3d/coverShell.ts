import * as THREE from 'three'
import { Controls, createControls } from './coverControls'
import { extrude, grow, letters, Point, rectangle, rounded, sweep } from './coverGeometry'

// The case of Lotec's machine, the QC | 20, measured from a photo of the real one. The back and
// the left side are not in it, so they are plain. The landing page in docs/ uses this file too.
//
// Millimetres, Y up. In here the front of the base is x = 0 and the front is +X. The right side,
// seen from the front, is z = 0 and the left side is z = WIDTH.

const WIDTH = 475
const HEIGHT = 300
const BACK = -293
/** Puts the door in front of the jar, the lid over the wheel and the ring over the grinder */
const ORIGIN = new THREE.Vector3(94, -1, -180)

/** The round edges of the two sides. The front, the top and the back are flat between them. */
const EDGE = 6
const SHEET = 5

// The upper front leans back. It goes through the crease, at 7.5 and 192.
const LEAN = 0.4676
const leaning = (y: number): number => 7.5 - LEAN * (y - 192)
const UP = new THREE.Vector2(-LEAN, 1).normalize()
const TOP_FRONT = leaning(HEIGHT)
/** Where the upper front starts to bend into the top */
const BEND = 18
const BEND_LOW = HEIGHT - BEND * UP.y

/** The lower edge of the upper front: low on the left, a ramp of 30 degrees, high on the right */
function creaseAt(z: number): number {
  const soft = (distance: number, reach = 9): number => {
    if (distance < -reach) return 0
    return distance > reach ? distance : (distance + reach) ** 2 / (4 * reach)
  }
  return 190 - (47 / 77) * (soft(z - 338) - soft(z - 415))
}
/** Under the crease, the case goes back in to meet the lower front */
const chinAt = (z: number): number => creaseAt(z) - 16 - ((190 - creaseAt(z)) / 47) * 26

/** From the lower front, around the chin, to the upper front. Always the same number of points. */
function chin(z: number): THREE.Vector2[] {
  const low = new THREE.Vector2(0, chinAt(z))
  const high = new THREE.Vector2(leaning(creaseAt(z)), creaseAt(z))
  const reach = low.distanceTo(high) * 0.4
  const along = high.clone().sub(low).setLength(reach)
  const bend = (from: THREE.Vector2, corner: THREE.Vector2, to: THREE.Vector2): THREE.Vector2[] =>
    new THREE.QuadraticBezierCurve(from, corner, to).getPoints(8)
  return [
    ...bend(new THREE.Vector2(0, low.y - reach), low, low.clone().add(along)),
    ...bend(high.clone().sub(along), high, high.clone().addScaledVector(UP, 3)),
  ]
}
const topBend = new THREE.QuadraticBezierCurve(
  new THREE.Vector2(leaning(BEND_LOW), BEND_LOW),
  new THREE.Vector2(TOP_FRONT, HEIGHT),
  new THREE.Vector2(TOP_FRONT - BEND, HEIGHT)
).getPoints(12)
const backBend = new THREE.QuadraticBezierCurve(
  new THREE.Vector2(BACK + EDGE, HEIGHT),
  new THREE.Vector2(BACK, HEIGHT),
  new THREE.Vector2(BACK, HEIGHT - EDGE)
).getPoints(8)

/** The lower edge of a part that follows the crease, from the left to the right */
function alongCrease(left: number, right: number, above: (z: number) => number): Point[] {
  const steps = 120
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const z = left + ((right - left) * i) / steps
    return [z, above(z)]
  })
}

// Faces of the case. Their shapes are drawn as seen from outside: to the right, and up.
interface Face {
  matrix: THREE.Matrix4
  place: (a: number, b: number) => Point
}
function face(
  right: [number, number, number],
  up: [number, number, number],
  origin: [number, number, number],
  place: Face['place']
): Face {
  const x = new THREE.Vector3(...right)
  const y = new THREE.Vector3(...up)
  const matrix = new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(...origin)
  return { matrix, place }
}
/** Drawn as z and y */
const LOWER = face([0, 0, -1], [0, 1, 0], [0, 0, 0], (z, y) => [-z, y])
const UPPER = face([0, 0, -1], [UP.x, UP.y, 0], [leaning(0), 0, 0], (z, y) => [-z, y / UP.y])
/** Drawn as z and x */
const TOP = face([0, 0, -1], [-1, 0, 0], [0, HEIGHT, 0], (z, x) => [-z, -x])
/** Drawn as x and y */
const RIGHT = face([-1, 0, 0], [0, 1, 0], [0, 0, 0], (x, y) => [-x, y])
const LEFT = face([1, 0, 0], [0, 1, 0], [0, 0, WIDTH], (x, y) => [x, y])

// The visor is one sheet of blue acrylic. It lies on the white front, where it looks bright,
// and over the openings, where it looks dark.
const VISOR: Point[] = [
  ...alongCrease(WIDTH, 8, (z) => creaseAt(z) + 4),
  [8, 212],
  [106, 212],
  [110, 281],
  [243, 281],
  [251, 262],
  [461, 262],
  [461, 281],
  [WIDTH, 281],
]
const VISOR_OPENING: Point[] = [
  ...alongCrease(468, 108, (z) => creaseAt(z) + 8.5),
  [112, 240],
  [122, 264],
  [126, 275],
  [239, 275],
  [253, 255],
  [452, 255],
  [467, 258],
]
const VISOR_CORNER = rectangle(78, 199, 14, 208)
const LID_GRIP: Point[] = [
  [415, 270],
  [396, 281],
  [320, 281],
  [301, 270],
]
const FLAP = rectangle(105, 212, 9, 282.5)
const FLAP_GRIP: Point[] = [
  [97, 222],
  [85, 240],
  [41, 240],
  [28, 222],
]
const LID = rectangle(458, -228, 257, -57)
/** Ends where the top starts to bend */
const LID_OPENING = rectangle(454, -224, 261, -64)
const DOOR: Point[] = [
  [236, 14],
  [236, 152],
  [126, 152],
  [126, 131],
  [115, 118],
  [115, 45],
  [121, 37],
  [121, 14],
]
const DOOR_OPENING: Point[] = [
  [232, 18],
  [232, 148],
  [130, 148],
  [130, 130],
  [119, 116],
  [119, 46],
  [125, 38],
  [125, 18],
]
const DOOR_HANDLE: Point[] = [
  [240, 52],
  [240, 120],
  [234, 130],
  [226, 130],
  [226, 45],
  [234, 45],
]
const DRAWER_GRIP: Point[] = [
  [335, 142],
  [335, 151],
  [311, 151],
  [304, 157],
  [273, 157],
  [264, 151],
  [246, 151],
  [246, 142],
]
const DRAWER_TAB: Point[] = [
  [312, 146],
  [303, 156],
  [274, 156],
  [263, 146],
]
const METAL: Point[] = [
  [-27, 37],
  [-27, 190],
  [-23, 199],
  [-55, 269],
  [-284, 269],
  [-284, 37],
]

const WHITE = '#ececea'
const BLUE = '#1a4f92'

export interface Shell {
  group: THREE.Group
  controls: Pick<Controls, 'setScreen' | 'setPressed' | 'setHovered'>
  /** From the plane of the controls to the group */
  controlsMatrix: THREE.Matrix4
  /** The colour of the ring on the top */
  setStatus: (color: string) => void
  setOpacity: (opacity: number) => void
  dispose: () => void
}

export function createShell(): Shell {
  const group = new THREE.Group()
  const body = new THREE.Group()
  body.position.copy(ORIGIN)
  group.add(body)

  const materials: { material: THREE.Material; opacity: number }[] = []
  const fading = <T extends THREE.Material>(material: T, opacity = 1): T => {
    material.transparent = true
    materials.push({ material, opacity })
    return material
  }
  const matt = (color: string, roughness = 0.8): THREE.MeshStandardMaterial =>
    fading(new THREE.MeshStandardMaterial({ color, roughness }))

  const paint = matt(WHITE)
  const shade = matt('#b9bbba')
  const line = matt('#17212c')
  const trim = matt(BLUE, 0.5)
  const dark = matt('#14181c')
  const mesh = matt('#5a5048')
  const metal = fading(
    new THREE.MeshStandardMaterial({ color: '#b3bab9', metalness: 0.3, roughness: 0.55 })
  )

  // Drawn first and only into the depth buffer, so that the case fades as one surface
  // and its inner walls never show through it
  const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true })
  const addSolid = (geometry: THREE.BufferGeometry, material: THREE.Material): void => {
    const depth = new THREE.Mesh(geometry, depthOnly)
    depth.renderOrder = 10
    const surface = new THREE.Mesh(geometry, material)
    surface.renderOrder = 11
    surface.receiveShadow = true
    body.add(depth, surface)
  }
  const addOver = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    order: number
  ): void => {
    const over = new THREE.Mesh(geometry, material)
    over.renderOrder = order
    body.add(over)
  }

  /** A sheet on a face, from a depth under its surface to a height above it */
  const sheet = (
    { matrix, place }: Face,
    outline: Point[],
    from: number,
    to: number,
    { holes = [] as Point[][], corner = 0, edge = 0 } = {}
  ): THREE.BufferGeometry => {
    const draw = (points: Point[]): Point[] =>
      rounded(
        points.map(([a, b]) => place(a, b)),
        corner
      )
    return extrude(draw(outline), holes.map(draw), from, to, edge).applyMatrix4(matrix)
  }
  /** A thin line around an outline, just over the surface */
  const addLine = (
    on: Face,
    outline: Point[],
    width: number,
    material: THREE.Material,
    { corner = 2, height = 0.25 } = {}
  ): void => {
    const inner = rounded(
      outline.map(([a, b]) => on.place(a, b)),
      corner
    )
    addSolid(extrude(grow(inner, width), [inner], -0.5, height).applyMatrix4(on.matrix), material)
  }

  // The two sides, with their round edges
  const profile = (z: number): Point[] =>
    [new THREE.Vector2(0, 0), ...chin(z), ...topBend, ...backBend, new THREE.Vector2(BACK, 0)].map(
      ({ x, y }): Point => [x, y]
    )
  for (const [side, z] of [
    [RIGHT, 0],
    [LEFT, WIDTH],
  ] as const) {
    addSolid(sheet(side, profile(z), -EDGE * 2, 0, { edge: EDGE }), paint)
    addSolid(sheet(side, METAL, -0.5, 0.4, { corner: 1.5 }), metal)
    addLine(side, METAL, 1.3, line)
  }

  // What is between them
  const left = WIDTH - EDGE
  const right = EDGE
  const between = Array.from({ length: 121 }, (_, i) => left + ((right - left) * i) / 120)
  const endOfChin = (z: number): number => chin(z).at(-1)!.y
  addSolid(
    sheet(
      LOWER,
      [...alongCrease(left, right, (z) => chin(z)[0].y), [right, 0], [left, 0]],
      -SHEET,
      0,
      { holes: [DOOR_OPENING] }
    ),
    paint
  )
  addSolid(sweep(between, chin), paint)
  addSolid(
    sheet(
      UPPER,
      [...alongCrease(left, right, endOfChin), [right, BEND_LOW], [left, BEND_LOW]],
      -SHEET,
      0,
      { holes: [VISOR_OPENING, VISOR_CORNER, LID_GRIP, FLAP_GRIP] }
    ),
    paint
  )
  addSolid(
    sweep([left, right], () => topBend),
    paint
  )
  const ring = { z: 178, x: -90, radius: 9 }
  const circle = (radius: number): Point[] =>
    Array.from({ length: 48 }, (_, i): Point => {
      const angle = (i / 48) * Math.PI * 2
      return [ring.z + radius * Math.cos(angle), ring.x + radius * Math.sin(angle)]
    })
  const hinges = [rectangle(452, -254, 424, -240), rectangle(268, -254, 238, -240)]
  addSolid(
    sheet(TOP, rectangle(left, BACK + EDGE, right, TOP_FRONT - BEND), -SHEET, 0, {
      holes: [LID_OPENING, circle(ring.radius), ...hinges],
    }),
    paint
  )
  addSolid(
    sweep([left, right], () => backBend),
    paint
  )
  addSolid(
    new THREE.BoxGeometry(SHEET, HEIGHT - EDGE, left - right).translate(
      BACK + SHEET / 2,
      (HEIGHT - EDGE) / 2,
      WIDTH / 2
    ),
    paint
  )

  // The flap over the grinder, and the seam of the lid, which goes over the front edge
  addSolid(sheet(UPPER, FLAP, -1, 1.8, { holes: [FLAP_GRIP], corner: 1.5 }), paint)
  addLine(UPPER, FLAP, 1, line, { corner: 1.5 })
  addSolid(sheet(UPPER, rectangle(104, 282, 9, 284), 0, 2), line)
  addLine(UPPER, FLAP_GRIP, 1.8, trim, { corner: 3, height: 2 })
  addSolid(sheet(UPPER, rectangle(101, 218, 24, 244), -8, -SHEET - 0.1), mesh)
  addLine(UPPER, LID_GRIP, 1.2, trim, { corner: 3 })
  addSolid(sheet(UPPER, rectangle(419, 266, 297, 283), -8, -SHEET - 0.1), dark)
  const seam = topBend.map(({ x, y }) => new THREE.Vector2(x + 0.15, y + 0.15))
  seam.unshift(new THREE.Vector2(leaning(266) + 0.15, 266.15))
  seam.push(new THREE.Vector2(-236, HEIGHT + 0.15))
  addSolid(
    sweep([250.6, 249.6], () => seam),
    line
  )
  for (const hinge of hinges) addSolid(sheet(TOP, hinge, -8, -6), shade)
  addSolid(
    new THREE.CylinderGeometry(2.6, 2.6, 160, 20)
      .rotateX(Math.PI / 2)
      .translate(-236, HEIGHT + 0.6, 346),
    paint
  )

  // The ring and its dish
  const status = fading(new THREE.MeshBasicMaterial({ color: BLUE, toneMapped: false }))
  addSolid(sheet(TOP, circle(ring.radius + 3), -0.5, 0.4, { holes: [circle(ring.radius)] }), status)
  addSolid(sheet(TOP, circle(ring.radius + 1), -7, -SHEET - 0.1), shade)

  // The front of the base
  addSolid(sheet(LOWER, DRAWER_GRIP, -0.5, 0.25, { corner: 1.5 }), line)
  addSolid(sheet(LOWER, DRAWER_TAB, -0.5, 0.5, { corner: 1.5 }), shade)
  addLine(LOWER, DOOR, 1.2, trim)
  addSolid(sheet(LOWER, DOOR_HANDLE, 0, 11, { corner: 4, edge: 2.5 }), shade)
  const screws: [Face, number, number][] = [
    [LOWER, 433, 10],
    [LOWER, 50, 10],
    [RIGHT, -44, 10],
    [RIGHT, -247, 10],
    [LEFT, -44, 10],
    [LEFT, -247, 10],
  ]
  for (const [on, a, b] of screws) {
    const [x, y] = on.place(a, b)
    addSolid(new THREE.CircleGeometry(2.6, 24).translate(x, y, 0.25).applyMatrix4(on.matrix), line)
  }

  // Blue acrylic takes light away from what is behind it, so it multiplies. The shine is added
  // on top of that.
  const tint = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.ZeroFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  })
  // It is darker inside the case than the lights of the scene make it
  const dim = tint.clone()
  const clear = new THREE.Color('#ffffff')
  const dusk = new THREE.Color().setRGB(0.6, 0.6, 0.64, THREE.SRGBColorSpace)
  const acrylic = new THREE.Color().setRGB(0.1, 0.56, 0.9, THREE.SRGBColorSpace)
  const shine = fading(
    new THREE.MeshPhysicalMaterial({
      color: '#000000',
      roughness: 0.08,
      ior: 1.5,
      envMapIntensity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  const addAcrylic = (on: Face, outline: Point[], height: number, corner: number): void => {
    const pane = sheet(on, outline, height - 0.1, height, { corner })
    addOver(pane, tint, 12)
    addOver(pane, shine, 13)
  }
  for (const [on, opening] of [
    [UPPER, VISOR_OPENING],
    [TOP, LID_OPENING],
    [LOWER, DOOR_OPENING],
  ] as const) {
    addOver(sheet(on, opening, 0.1 - SHEET, 0.2 - SHEET), dim, 12)
  }
  addAcrylic(UPPER, VISOR, 1.2, 1)
  addLine(UPPER, VISOR, 0.8, trim, { corner: 1, height: 1.2 })
  addAcrylic(TOP, LID, 0.9, 3)
  addLine(TOP, LID, 0.9, trim, { corner: 3, height: 0.6 })
  addAcrylic(LOWER, DOOR, 0.8, 2)

  // On the real one these are printed in blue
  const print = (text: string, height: number, on: Face, a: number, b: number): void => {
    const { geometry, texture } = letters(text, height, BLUE)
    const [x, y] = on.place(a, b)
    const ink = fading(new THREE.MeshBasicMaterial({ map: texture, depthWrite: false }))
    addOver(geometry.translate(x, y, 0.8).applyMatrix4(on.matrix), ink, 12)
  }
  print('LOTEC|A1', 12, TOP, 134, -268)
  print('QC|20', 21, RIGHT, -147, 57)

  const controls = createControls()
  controls.group.position.set(...UPPER.place(472, 222), 1.2)
  for (const material of controls.materials) fading(material)
  for (const solid of controls.solids) {
    const depth = new THREE.Mesh(solid.geometry, depthOnly)
    depth.renderOrder = 10
    // Over the visor, which is drawn after the other solid parts
    solid.renderOrder = 14
    // Next to it, so that both move when a button is pressed
    solid.parent!.add(depth)
  }
  controls.setScreen({ title: 'Lotec', value: '0/20' })
  const onUpper = new THREE.Group()
  onUpper.applyMatrix4(UPPER.matrix)
  onUpper.add(controls.group)
  body.add(onUpper)
  controls.group.updateWorldMatrix(true, false)

  // A dark lining, so that the machine stands out behind the acrylic. Only its far sides show.
  const lining = fading(
    new THREE.MeshStandardMaterial({
      color: '#3a444c',
      roughness: 0.9,
      envMapIntensity: 0.5,
      side: THREE.BackSide,
    })
  )
  const inside: Point[] = [
    [-8, -4],
    [-8, 178],
    [leaning(HEIGHT - 7) - 8, HEIGHT - 7],
    [BACK + 7, HEIGHT - 7],
    [BACK + 7, -4],
  ]
  addOver(sheet(LEFT, inside, 14 - WIDTH, -14), lining, 11)
  // The inner walls of the sides, up to the visor
  const wall = matt('#2b343b', 0.9)
  for (const [side, z] of [
    [RIGHT, 0],
    [LEFT, WIDTH],
  ] as const) {
    const shape: Point[] = [
      [-SHEET, 2],
      [-SHEET, chinAt(z) + 4],
      [leaning(creaseAt(z) + 5) - SHEET, creaseAt(z) + 5],
      [leaning(BEND_LOW) - SHEET, BEND_LOW],
      [BACK + SHEET, BEND_LOW],
      [BACK + SHEET, 2],
    ]
    addSolid(sheet(side, shape, -EDGE * 2 - 0.4, -EDGE * 2 - 0.1), wall)
  }

  return {
    group,
    controls,
    controlsMatrix: controls.group.matrixWorld.clone(),
    setStatus: (color) => void status.color.set(color),
    setOpacity(opacity) {
      group.visible = opacity > 0.002
      for (const entry of materials) entry.material.opacity = entry.opacity * opacity
      tint.color.lerpColors(clear, acrylic, opacity)
      dim.color.lerpColors(clear, dusk, opacity)
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof THREE.Mesh) object.geometry.dispose()
      })
      for (const { material } of materials) {
        if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose()
        material.dispose()
      }
      tint.dispose()
      dim.dispose()
      depthOnly.dispose()
    },
  }
}
