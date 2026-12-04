import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { createControls, ScreenText } from './coverControls'

// An outer cover for the machine, drawn around the model's real size. It is an illustration:
// the real machine does not have one. The landing page in docs/ uses this file too.
//
// One box of flat plates with one flat top. The front is two parallel planes: A, the upper
// band, and B, the lower body, which stands in front of it. The ledge between them follows
// B's top edge, the swoosh.
//
// Millimetres, Y up. The front faces +X, and +Z is on the left when seen from there.

const LEFT = 268
const RIGHT = -93
const BACK = -163
const FLOOR = -1
const TOP = 293
const PLANE_A = 78
const PLANE_B = 96

/** The radius of every outer edge. Plates are twice as thick, so their edges are half round. */
const EDGE = 4
/** Plate corners have to be wider than their edge, or three.js fills the openings */
const CORNER = 6
/** The crisper edge of the ledge and of the rest of plane B */
const LEDGE_EDGE = 2.5

/** A point in the plane of a plate, and how far from it the rounding starts */
type Corner = [u: number, v: number, radius: number]

const acrossAt = (fraction: number): number => LEFT + (RIGHT - LEFT) * fraction
const heightAt = (fraction: number): number => FLOOR + (TOP - FLOOR) * fraction
const LOW_SHELF = heightAt(0.4)
const HIGH_SHELF = heightAt(0.55)
/** A ramp of 30 degrees needs this much width to climb from one shelf to the other */
const RAMP_LEFT = acrossAt(0.29)
const RAMP_RIGHT = acrossAt(0.5)
/** With a bend of 30 degrees, this makes a radius of about 30 mm */
const BEND = 8

// Openings in the front, as z and y. Round edges make them a little wider at the face.
// The upper band has the pocket, the visor and the flap side by side.
const BAND_TOP = 248
const VISOR = rectangle(84, 182, -22, BAND_TOP, 6)
const FLAP = rectangle(-32, 178, -83, BAND_TOP + EDGE, 4)
const BAY = rectangle(51, 24, -51, 117, 12)
const PULL = rectangle(102, 136, 42, 147, 5.4)
/**
 * Bounded by the ledge below, because its own lower side is hidden behind plane B, and by the
 * overhang of the lid above
 */
const POCKET: Corner[] = [
  [256, 100, 6],
  [256, 281, 6],
  [102, 281, 6],
  [102, 124, 6],
]
/** 28 mm behind plane B */
const POCKET_BACK = PLANE_B - 28

/** The opening over the wheel, as z and x, and the frame of the lid around it */
const HATCH = rectangle(244, -100, 76, 66, 8)
const LID = rectangle(260, -116, 60, 84, 8)
const LID_HEIGHT = 9
const STATUS_RING = { x: -18, z: -17, inner: 22, outer: 27 }

/** From the corner with the largest u and the smallest v to the opposite one */
function rectangle(left: number, low: number, right: number, high: number, r: number): Corner[] {
  return [
    [left, low, r],
    [left, high, r],
    [right, high, r],
    [right, low, r],
  ]
}

const grow = (corners: Corner[], by: number): Corner[] => {
  const us = corners.map(([u]) => u)
  const vs = corners.map(([, v]) => v)
  const middleU = (Math.min(...us) + Math.max(...us)) / 2
  const middleV = (Math.min(...vs) + Math.max(...vs)) / 2
  return corners.map(([u, v, r]) => [
    u + Math.sign(u - middleU) * by,
    v + Math.sign(v - middleV) * by,
    Math.max(r + by, 0.5),
  ])
}

/** Draws a polygon with round corners, with u pointing left */
function trace<T extends THREE.Path>(path: T, corners: Corner[]): T {
  const points = corners.map(([u, v]) => new THREE.Vector2(-u, v))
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

/** Holes go round the other way, or their sides would face into the plate */
function outline(corners: Corner[], holes: Corner[][] = []): THREE.Shape {
  const shape = trace(new THREE.Shape(), corners)
  for (const hole of holes) shape.holes.push(trace(new THREE.Path(), [...hole].reverse()))
  return shape
}

/** Its edges are round within `from` and `to`, or cut at an angle with a single segment */
function extrude(
  shape: THREE.Shape,
  from: number,
  to: number,
  edge = 0,
  segments = 6
): THREE.BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    curveSegments: 14,
    depth: Math.max(to - from - edge * 2, 0.01),
    bevelEnabled: edge > 0,
    bevelThickness: edge,
    bevelSize: edge,
    bevelOffset: -edge,
    bevelSegments: segments,
  })
  return flatten(toCreasedNormals(geometry, 0.5)).translate(0, 0, from + edge)
}

/** Smoothing the round edges also bends the light on the flat faces next to them. Undo that. */
function flatten(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const positions = geometry.getAttribute('position')
  const normals = geometry.getAttribute('normal')
  const triangle = new THREE.Triangle()
  const flat = new THREE.Vector3()
  const normal = new THREE.Vector3()
  for (let i = 0; i < positions.count; i += 3) {
    triangle.setFromAttributeAndIndices(positions, i, i + 1, i + 2).getNormal(flat)
    const isFace = Math.abs(flat.z) > 0.999
    const isStraightEdge = Math.abs(flat.z) < 0.001
    if (!isFace && !isStraightEdge) continue
    for (let j = i; j < i + 3; j++) {
      if (isFace) normal.copy(flat)
      else normal.fromBufferAttribute(normals, j).setZ(0).normalize()
      normals.setXYZ(j, normal.x, normal.y, normal.z)
    }
  }
  return geometry
}

// Extruding goes along Z. These turn the result towards the front, the top or the left.
type Turn = (geometry: THREE.BufferGeometry) => THREE.BufferGeometry
/** Drawn as z and y */
const toFront: Turn = (geometry) => geometry.rotateY(Math.PI / 2)
/** Drawn as -z and x: see fromAbove */
const toTop: Turn = (geometry) => geometry.applyMatrix4(TOP_TURN)
const TOP_TURN = new THREE.Matrix4().makeBasis(
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(0, 1, 0)
)
const fromAbove = (corners: Corner[]): Corner[] =>
  corners.map(([z, x, r]): Corner => [-z, x, r]).reverse()
/** Drawn as -x and y */
const toLeft: Turn = (geometry) => geometry

export interface Shell {
  group: THREE.Group
  setScreen: (text: ScreenText) => void
  /** The colour of the light ring on the top */
  setStatus: (color: string) => void
  setOpacity: (opacity: number) => void
  dispose: () => void
}

export function createShell(): Shell {
  const group = new THREE.Group()
  const materials: { material: THREE.Material; opacity: number }[] = []
  const fading = <T extends THREE.Material>(material: T, opacity = 1): T => {
    material.transparent = true
    materials.push({ material, opacity })
    return material
  }

  // Matt, like painted sheet metal
  const paint = fading(new THREE.MeshStandardMaterial({ color: '#ececea', roughness: 0.85 }))
  const recess = fading(new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.85 }))
  const line = fading(new THREE.MeshStandardMaterial({ color: '#1b1d1f', roughness: 0.9 }))
  // Drawn first and only into the depth buffer, so that the cover fades as one surface
  // and its inner walls never show through it
  const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true })

  const addSolid = (geometry: THREE.BufferGeometry, material: THREE.Material): void => {
    const depth = new THREE.Mesh(geometry, depthOnly)
    depth.renderOrder = 10
    const surface = new THREE.Mesh(geometry, material)
    surface.renderOrder = 11
    surface.receiveShadow = true
    group.add(depth, surface)
  }
  const addOver = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    order = 12
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.renderOrder = order
    group.add(mesh)
    return mesh
  }

  // The box. Where two plates meet, their round edges fall together into one.
  const thick = EDGE * 2
  const face = rectangle(LEFT, FLOOR, RIGHT, TOP, CORNER)
  const side = rectangle(-BACK, FLOOR, -PLANE_A, TOP, CORNER)
  const top = rectangle(LEFT, BACK, RIGHT, PLANE_A, CORNER)
  const bayHole = grow(BAY, 1)
  addSolid(
    toFront(extrude(outline(face, [VISOR, POCKET, bayHole]), PLANE_A - thick, PLANE_A, EDGE)),
    paint
  )
  addSolid(toFront(extrude(outline(face), BACK, BACK + thick, EDGE)), paint)
  addSolid(toLeft(extrude(outline(side), LEFT - thick, LEFT, EDGE)), paint)
  addSolid(toLeft(extrude(outline(side), RIGHT, RIGHT + thick, EDGE)), paint)
  addSolid(
    toTop(extrude(outline(fromAbove(top), [fromAbove(HATCH)]), TOP - thick, TOP, EDGE)),
    paint
  )

  // Plane B. Its thickness is the ledge.
  const lower: Corner[] = [
    [LEFT, FLOOR, CORNER],
    [LEFT, LOW_SHELF, CORNER],
    [RAMP_LEFT, LOW_SHELF, BEND],
    [RAMP_RIGHT, HIGH_SHELF, BEND],
    [RIGHT, HIGH_SHELF, CORNER],
    [RIGHT, FLOOR, CORNER],
  ]
  const bevel = 8
  const body = outline(lower, [grow(BAY, bevel + 1), PULL])
  addSolid(toFront(extrude(body, PLANE_A - EDGE - LEDGE_EDGE, PLANE_B, LEDGE_EDGE)), paint)
  // The edge of the bay is cut at an angle, down to the opening itself
  addSolid(
    toFront(extrude(outline(grow(BAY, bevel * 2 + 2), [BAY]), 62, PLANE_B - 1, bevel, 1)),
    paint
  )
  addSolid(toFront(extrude(outline(grow(PULL, 4)), PLANE_B - 11, PLANE_B - 9)), recess)

  // The pocket behind the low shelf, and the controls in it
  addSolid(toFront(extrude(outline(grow(POCKET, 3)), POCKET_BACK - 2, POCKET_BACK)), recess)
  addSolid(
    toFront(
      extrude(outline(grow(POCKET, 2), [grow(POCKET, -0.6)]), POCKET_BACK, PLANE_A - EDGE + 1)
    ),
    recess
  )
  const controls = createControls()
  controls.group.position.set(POCKET_BACK + 4, LOW_SHELF + 5, 244)
  for (const material of controls.materials) fading(material)
  for (const solid of controls.solids) {
    const depth = new THREE.Mesh(solid.geometry, depthOnly)
    depth.renderOrder = 10
    solid.renderOrder = 11
    controls.group.add(depth)
  }
  controls.setScreen({ title: 'Lotec', value: '0 / 20', note: 'control de calidad de pastillas' })
  group.add(controls.group)

  // The visor, 2 mm behind plane A, with a dark line of 1 mm around it. Plain transparency
  // stands in for transmission, which would draw the whole scene twice.
  const tinted = fading(
    new THREE.MeshPhysicalMaterial({
      color: '#1e1e1e',
      roughness: 0.05,
      ior: 1.58,
      envMapIntensity: 1.6,
      depthWrite: false,
    }),
    0.42
  )
  const visorFront = PLANE_A - 2
  addOver(toFront(extrude(outline(grow(VISOR, -0.5)), visorFront - 3, visorFront)), tinted).name =
    'shell_visor'
  addOver(
    toFront(extrude(outline(grow(VISOR, 0.6), [grow(VISOR, -0.5)]), visorFront - 3, visorFront)),
    line
  )

  // The flap is closed and flush: only its gap and the notch for a finger can be seen
  const notch = new THREE.Shape()
  const flapMiddle = -(FLAP[0][0] + FLAP[2][0]) / 2
  const notchTop = BAND_TOP - 8
  notch.moveTo(flapMiddle - 13, notchTop)
  notch.lineTo(flapMiddle, notchTop - 9)
  notch.lineTo(flapMiddle + 13, notchTop)
  notch.lineTo(flapMiddle + 13, notchTop - 4)
  notch.lineTo(flapMiddle, notchTop - 13)
  notch.lineTo(flapMiddle - 13, notchTop - 4)
  const onA = (shape: THREE.Shape): THREE.BufferGeometry =>
    toFront(extrude(shape, PLANE_A - 1, PLANE_A + 0.15))
  addSolid(onA(outline(FLAP, [grow(FLAP, -1)])), line)
  addSolid(onA(notch), line)

  // The lid over the wheel: a raised square frame with a clear pane, hinged at the back
  addSolid(
    toTop(extrude(outline(fromAbove(LID), [fromAbove(HATCH)]), TOP - 2, TOP + LID_HEIGHT, 2)),
    paint
  )
  const glass = fading(
    new THREE.MeshPhysicalMaterial({ color: '#dfe6ea', roughness: 0.06, depthWrite: false }),
    0.14
  )
  addOver(toTop(extrude(outline(fromAbove(grow(HATCH, 1))), TOP + 3, TOP + 5)), glass, 13)
  for (const z of [215, 105]) {
    addSolid(
      new THREE.CylinderGeometry(4, 4, 30, 24).rotateX(Math.PI / 2).translate(-118, TOP + 4, z),
      line
    )
  }

  const { x, z, inner, outer } = STATUS_RING
  const ring = (from: number, to: number, y: number): THREE.BufferGeometry =>
    new THREE.RingGeometry(from, to, 72).rotateX(-Math.PI / 2).translate(x, y, z)
  addSolid(ring(inner - 2.5, outer + 2.5, TOP + 0.15), line)
  const status = fading(new THREE.MeshBasicMaterial({ color: '#dfe7ea', toneMapped: false }))
  addSolid(ring(inner, outer, TOP + 0.3), status)

  // A dark lining, so that the visor looks smoked and the machine stands out behind it. Only
  // its far sides are drawn.
  const lining = fading(
    new THREE.MeshStandardMaterial({
      color: '#15191c',
      roughness: 0.9,
      envMapIntensity: 0.5,
      side: THREE.BackSide,
    })
  )
  const gap = thick + 0.5
  const inside = new THREE.Box3(
    new THREE.Vector3(BACK + gap, FLOOR - 4, RIGHT + gap),
    new THREE.Vector3(POCKET_BACK - 3, TOP - gap, LEFT - gap)
  )
  const size = inside.getSize(new THREE.Vector3())
  const centre = inside.getCenter(new THREE.Vector3())
  const walls = new THREE.BoxGeometry(size.x, size.y, size.z).translate(...centre.toArray())
  addOver(walls, lining, 11)

  return {
    group,
    setScreen: controls.setScreen,
    setStatus: (color) => void status.color.set(color),
    setOpacity(opacity) {
      group.visible = opacity > 0.002
      for (const entry of materials) entry.material.opacity = entry.opacity * opacity
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof THREE.Mesh) object.geometry.dispose()
      })
      for (const { material } of materials) {
        if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose()
        material.dispose()
      }
      depthOnly.dispose()
    },
  }
}
