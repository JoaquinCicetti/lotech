import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import logoSvg from '../../assets/logo.svg?raw'
import { createControls, ScreenText } from './coverControls'

// An outer cover for the machine, drawn around the model's real size. It is an illustration:
// the real machine does not have one. The landing page in docs/ uses this file too.
// Millimetres, Y up. The front faces +X, and +Z is on the left when seen from there.

const BACK = -144
const FRONT = 59
/** Half the thickness of the front and back panels, and the radius of their edges */
const EDGE = 8
const WALL = 3
const FLOOR = -1
const DECK = 214.5
const TOP = 299
/** Where the low part, under the wheel, meets the tall part, around the grinder */
const STEP = 71
const LEFT = 257
const RIGHT = -82

/** The middle of the dosing wheel, which stays outside under a clear lid */
const WHEEL = { x: -46.5, z: 159 }

/** How far the light of one LED spreads in the plastic, in mm, and how bright it looks */
const GLOW_REACH = 60
const GLOW_STRENGTH = 0.3

type Corner = [z: number, y: number, radius: number]

const outline = (inset: number): Corner[] => [
  [LEFT - inset, FLOOR + inset, 5],
  [LEFT - inset, DECK - inset, 24 - inset],
  [STEP - inset, DECK - inset, 12 + inset],
  [STEP - inset, TOP - inset, 26 - inset],
  [RIGHT + inset, TOP - inset, 26 - inset],
  [RIGHT + inset, FLOOR + inset, 5],
]

/** How far the lower body stands out in front of the upper band, and the radius of its lip */
const PROUD = 5
const LIP = 6

/**
 * The lower body. Its top edge is a low shelf on the left, a ramp and a high shelf on the
 * right, at 40% and 55% of the height, with bends wide enough to read as one swoosh.
 * Its corners have to be wider than its lip, or the openings in it would be filled.
 */
const LOWER: Corner[] = [
  [LEFT, FLOOR, 10],
  [LEFT, 120, 10],
  [166, 120, 24],
  [92, 165, 24],
  [RIGHT, 165, 10],
  [RIGHT, FLOOR, 10],
]

/**
 * The pocket above the low shelf, for the controls. As with the visor, the round edge makes
 * it EDGE wider at the face. Its lower side is hidden behind the lower body.
 */
const POCKET: Corner[] = [
  [232, 106, 6],
  [232, 190, 10],
  [98, 190, 14],
  [98, 112, 6],
]
/** Its back wall, 28 mm behind the face of the lower body */
const POCKET_BACK = 44

/** The opening in front of the jar */
const BAY: Corner[] = [
  [53, 24, 14],
  [53, 143, 14],
  [-53, 143, 14],
  [-53, 24, 14],
]

/**
 * The viewing window, in front of the grinder. This is its narrowest part: the round edge adds
 * EDGE to every side, which makes it 38% of the width and 25% of the height at the face. It
 * cannot be wider, or it would cut into the round edges of the cover itself.
 */
const VISOR: Corner[] = [
  [51, 197, 8],
  [51, 257, 8],
  [-62, 257, 8],
  [-62, 197, 8],
]
/** How far the visor lies behind the face, and its thickness */
const VISOR_INSET = 2
const VISOR_THICKNESS = 3

/** Grows a rectangle like the two above to every side */
const grow = (corners: Corner[], by: number): Corner[] => {
  const middle = (corners[0][1] + corners[1][1]) / 2
  return corners.map(([z, y, r]) => [z + Math.sign(z) * by, y + Math.sign(y - middle) * by, r + by])
}

const growPocket = (by: number): Corner[] =>
  POCKET.map(([z, y, r], i) => [
    z + (i < 2 ? by : -by),
    y + (i === 1 || i === 2 ? by : -by),
    r + by,
  ])

/** Draws a polygon with round corners. Extruding goes along X, which turns Z around. */
function trace<T extends THREE.Path>(path: T, corners: Corner[]): T {
  const points = corners.map(([z, y]) => new THREE.Vector2(-z, y))
  corners.forEach(([, , radius], i) => {
    const corner = points[i]
    const before = points.at(i - 1)!
    const after = points[(i + 1) % points.length]
    const start = corner.clone().add(before.clone().sub(corner).setLength(radius))
    const end = corner.clone().add(after.clone().sub(corner).setLength(radius))
    if (i === 0) path.moveTo(start.x, start.y)
    else path.lineTo(start.x, start.y)
    path.quadraticCurveTo(corner.x, corner.y, end.x, end.y)
  })
  path.closePath()
  return path
}

const extrude = (
  shape: THREE.Shape,
  from: number,
  options: THREE.ExtrudeGeometryOptions
): THREE.BufferGeometry =>
  toCreasedNormals(new THREE.ExtrudeGeometry(shape, { curveSegments: 14, ...options }), 0.5)
    .rotateY(Math.PI / 2)
    .translate(from, 0, 0)

const PANEL: THREE.ExtrudeGeometryOptions = {
  depth: 0.01,
  bevelThickness: EDGE,
  bevelSize: EDGE,
  bevelOffset: -EDGE,
  bevelSegments: 8,
}

/**
 * Makes a material glow where lights behind it shine through, as white plastic does: bright
 * and narrow next to each light, wide and faint further away.
 */
function spreadLight(
  material: THREE.Material,
  positions: THREE.Vector3[]
): (colors: THREE.Color[], brightness: number) => void {
  const uniforms = {
    ledPositions: { value: positions },
    ledColors: { value: positions.map(() => new THREE.Color(0)) },
    ledBrightness: { value: 0 },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vShellPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShellPosition = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vShellPosition;
        uniform vec3 ledPositions[${positions.length}];
        uniform vec3 ledColors[${positions.length}];
        uniform float ledBrightness;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (ledBrightness > 0.0) {
          vec3 glow = vec3(0.0);
          for (int i = 0; i < ${positions.length}; i++) {
            vec3 away = (vShellPosition - ledPositions[i]) / ${GLOW_REACH.toFixed(1)};
            glow += ledColors[i] / pow(1.0 + dot(away, away), 1.5);
          }
          glow *= ledBrightness * ${GLOW_STRENGTH.toFixed(2)};
          totalEmissiveRadiance += glow;
          // In a lit room white paint would wash the colour out, so it takes some of it
          float peak = max(glow.r, max(glow.g, glow.b));
          diffuseColor.rgb *= mix(vec3(1.0), glow / max(peak, 0.0001), 0.75 * peak / (peak + 0.15));
        }`
      )
  }
  return (colors, brightness) => {
    uniforms.ledColors.value = colors
    uniforms.ledBrightness.value = brightness
  }
}

export interface Shell {
  group: THREE.Group
  /** One colour for each light given to createShell, and a brightness from 0 to 1 */
  setLights: (colors: THREE.Color[], brightness: number) => void
  setScreen: (text: ScreenText) => void
  setOpacity: (opacity: number) => void
  dispose: () => void
}

/** The lights are the positions of the LEDs inside, if their light should show through */
export async function createShell(lights: THREE.Vector3[] = []): Promise<Shell> {
  const group = new THREE.Group()

  const walls = trace(new THREE.Shape(), outline(0))
  // Holes go round the other way, or their sides would face into the wall
  walls.holes.push(trace(new THREE.Path(), outline(WALL).reverse()))
  const front = trace(new THREE.Shape(), outline(0))
  for (const opening of [BAY, VISOR, POCKET]) {
    front.holes.push(trace(new THREE.Path(), [...opening].reverse()))
  }
  const lower = trace(new THREE.Shape(), LOWER)
  lower.holes.push(trace(new THREE.Path(), [...BAY].reverse()))

  const paint = new THREE.MeshPhysicalMaterial({
    color: '#d3dbe0',
    roughness: 0.38,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    transparent: true,
  })
  const setLights = lights.length > 0 ? spreadLight(paint, lights) : () => {}
  // Drawn first and only into the depth buffer, so that the cover fades as one surface
  // and its inner walls never show through it
  const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false })
  depthOnly.transparent = true

  const addSolid = (geometry: THREE.BufferGeometry, material: THREE.Material): void => {
    const depth = new THREE.Mesh(geometry, depthOnly)
    depth.renderOrder = 10
    const surface = new THREE.Mesh(geometry, material)
    surface.renderOrder = 11
    surface.receiveShadow = true
    group.add(depth, surface)
  }
  for (const geometry of [
    extrude(walls, BACK, { depth: FRONT - BACK, bevelEnabled: false }),
    extrude(front, FRONT, PANEL),
    extrude(lower, FRONT + EDGE + PROUD - LIP, {
      ...PANEL,
      bevelThickness: LIP,
      bevelSize: LIP,
      bevelOffset: -LIP,
    }),
    extrude(trace(new THREE.Shape(), outline(0)), BACK, PANEL),
  ]) {
    addSolid(geometry, paint)
  }

  const recess = new THREE.MeshStandardMaterial({
    color: '#2a2a2a',
    roughness: 0.8,
    transparent: true,
  })
  const tub = trace(new THREE.Shape(), growPocket(3))
  tub.holes.push(trace(new THREE.Path(), [...POCKET].reverse()))
  // The shelf and the ramp go on into the pocket
  const shelf = trace(new THREE.Shape(), [
    [233, 100, 1],
    [233, 119, 1],
    [166, 119, 24],
    [97, 156, 1],
    [97, 100, 1],
  ])
  const block = { bevelEnabled: false }
  addSolid(extrude(tub, POCKET_BACK, { ...block, depth: FRONT - POCKET_BACK }), recess)
  addSolid(
    extrude(trace(new THREE.Shape(), growPocket(3)), POCKET_BACK - 1, { ...block, depth: 1 }),
    recess
  )
  addSolid(extrude(shelf, POCKET_BACK, { ...block, depth: FRONT + 2 - POCKET_BACK }), recess)
  // Holds the module, and hides the plate of the machine that reaches in here
  addSolid(new THREE.BoxGeometry(20, 60, 28).translate(POCKET_BACK + 9, 136, 177), recess)

  const controls = createControls()
  controls.group.position.set(62, 127, 227)
  for (const material of controls.materials) material.transparent = true
  for (const solid of controls.solids) {
    const depth = new THREE.Mesh(solid.geometry, depthOnly)
    depth.renderOrder = 10
    solid.renderOrder = 11
    controls.group.add(depth)
  }
  controls.setScreen({ title: 'Lotec', value: '0 / 20', note: 'control de calidad de pastillas' })
  group.add(controls.group)

  // A dark lining, so that the windows look smoked and the machine stands out behind them
  const dark = new THREE.MeshStandardMaterial({
    color: '#12181d',
    roughness: 0.9,
    envMapIntensity: 0.5,
    transparent: true,
  })
  const sides = trace(new THREE.Shape(), outline(WALL + 0.3))
  sides.holes.push(trace(new THREE.Path(), outline(WALL + 1).reverse()))
  const inside = BACK + EDGE
  for (const geometry of [
    extrude(sides, inside, { depth: FRONT - EDGE - inside, bevelEnabled: false }),
    extrude(trace(new THREE.Shape(), outline(WALL + 1)), inside + 0.5, {
      depth: 0.5,
      bevelEnabled: false,
    }),
  ]) {
    const lining = new THREE.Mesh(geometry, dark)
    lining.renderOrder = 11
    group.add(lining)
  }

  const badge = new THREE.MeshBasicMaterial({
    map: await drawLogo(),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(122, 122 * (209.96 / 344.01)), badge)
  logo.rotation.y = Math.PI / 2
  logo.position.set(FRONT + EDGE + PROUD + 0.4, 60, 164)
  logo.renderOrder = 12

  // A dark frame around the bay
  const frameShape = trace(new THREE.Shape(), BAY)
  frameShape.holes.push(trace(new THREE.Path(), grow(BAY, -4).reverse()))
  const graphite = new THREE.MeshStandardMaterial({
    color: '#26313a',
    roughness: 0.45,
    metalness: 0.3,
    transparent: true,
  })
  const frame = new THREE.Mesh(
    extrude(frameShape, FRONT - EDGE, { depth: EDGE * 2 + PROUD + 1, bevelEnabled: false }),
    graphite
  )
  frame.renderOrder = 12

  const smoked = new THREE.MeshPhysicalMaterial({
    color: '#081520',
    roughness: 0.08,
    transparent: true,
    depthWrite: false,
  })
  const door = new THREE.Mesh(
    extrude(trace(new THREE.Shape(), BAY), FRONT + PROUD, { depth: 2, bevelEnabled: false }),
    smoked
  )
  door.renderOrder = 12

  // Tinted polycarbonate. Plain transparency stands in for transmission, which would draw the
  // whole scene twice, so the reflections need a push to stay strong.
  const tinted = new THREE.MeshPhysicalMaterial({
    color: '#1e1e1e',
    roughness: 0.05,
    ior: 1.58,
    envMapIntensity: 1.6,
    transparent: true,
    depthWrite: false,
  })
  // The edge of the opening is round, so it is a little wider where the visor sits
  const visorFront = FRONT + EDGE - VISOR_INSET
  const visor = new THREE.Mesh(
    extrude(trace(new THREE.Shape(), grow(VISOR, 1.7)), visorFront - VISOR_THICKNESS, {
      depth: VISOR_THICKNESS,
      bevelEnabled: false,
    }),
    tinted
  )
  visor.name = 'shell_visor'
  visor.renderOrder = 12
  // A dark line of 1 mm around it
  const revealShape = trace(new THREE.Shape(), grow(VISOR, 2.7))
  revealShape.holes.push(trace(new THREE.Path(), grow(VISOR, 1.7).reverse()))
  const reveal = new THREE.Mesh(
    extrude(revealShape, visorFront - VISOR_THICKNESS, {
      depth: VISOR_THICKNESS,
      bevelEnabled: false,
    }),
    graphite
  )
  reveal.renderOrder = 12

  const glass = new THREE.MeshPhysicalMaterial({
    color: '#d8eefa',
    roughness: 0.06,
    transparent: true,
    depthWrite: false,
  })
  const radius = 86
  const height = 26
  const profile = [
    [radius, 0],
    [radius, height - 6],
    [radius - 1.8, height - 1.8],
    [radius - 6, height],
    [0, height],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  const lid = new THREE.Mesh(new THREE.LatheGeometry(profile, 96), glass)
  lid.position.set(WHEEL.x, DECK, WHEEL.z)
  lid.renderOrder = 13
  group.add(logo, door, frame, visor, reveal, lid)

  return {
    group,
    setLights,
    setScreen: controls.setScreen,
    setOpacity(opacity) {
      group.visible = opacity > 0.002
      paint.opacity = opacity
      dark.opacity = opacity
      recess.opacity = opacity
      for (const material of controls.materials) material.opacity = opacity
      badge.opacity = opacity
      graphite.opacity = opacity
      smoked.opacity = 0.5 * opacity
      tinted.opacity = 0.42 * opacity
      glass.opacity = 0.2 * opacity
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof THREE.Mesh) object.geometry.dispose()
      })
      badge.map?.dispose()
      for (const material of controls.materials) {
        if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose()
        material.dispose()
      }
      for (const material of [
        paint,
        depthOnly,
        recess,
        dark,
        badge,
        graphite,
        smoked,
        tinted,
        glass,
      ])
        material.dispose()
    },
  }
}

async function drawLogo(): Promise<THREE.Texture> {
  const image = new Image()
  // Firefox only draws an SVG that says how big it is
  const sized = logoSvg.replace('<svg ', '<svg width="1376" height="840" ')
  image.src = `data:image/svg+xml,${encodeURIComponent(sized)}`
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = 1376
  canvas.height = 840
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
