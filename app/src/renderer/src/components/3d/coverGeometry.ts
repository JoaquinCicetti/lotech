import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// The shapes the cover is made of. Outlines are lists of points, without the first one repeated.

export type Point = [number, number]

export const rectangle = (a0: number, b0: number, a1: number, b1: number): Point[] => [
  [a0, b0],
  [a0, b1],
  [a1, b1],
  [a1, b0],
]

const area = (points: Point[]): number =>
  points.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length]
    return sum + (x * nextY - nextX * y) / 2
  }, 0)

const turned = (points: Point[], anticlockwise: boolean): Point[] =>
  area(points) > 0 === anticlockwise ? points : [...points].reverse()

/** Cuts the corners round. Short sides and almost straight corners are left alone. */
export function rounded(points: Point[], reach: number): Point[] {
  if (reach === 0) return points
  const all = points.map(([x, y]) => new THREE.Vector2(x, y))
  return all.flatMap((corner, i): Point[] => {
    const toBefore = all
      .at(i - 1)!
      .clone()
      .sub(corner)
    const toAfter = all[(i + 1) % all.length].clone().sub(corner)
    const straight = Math.abs(toBefore.angleTo(toAfter)) > Math.PI - 0.12
    if (straight) return [[corner.x, corner.y]]
    const cut = Math.min(reach, toBefore.length() * 0.45, toAfter.length() * 0.45)
    return new THREE.QuadraticBezierCurve(
      corner.clone().add(toBefore.setLength(cut)),
      corner,
      corner.clone().add(toAfter.setLength(cut))
    )
      .getPoints(6)
      .map(({ x, y }): Point => [x, y])
  })
}

/** Moves every side of an outline outwards */
export function grow(points: Point[], by: number): Point[] {
  const outline = turned(points, true)
  const normal = (from: Point, to: Point): THREE.Vector2 =>
    new THREE.Vector2(to[1] - from[1], from[0] - to[0]).normalize()
  return outline.map((point, i): Point => {
    const before = normal(outline.at(i - 1)!, point)
    const after = normal(point, outline[(i + 1) % outline.length])
    const middle = before.clone().add(after).normalize()
    const distance = by / Math.max(middle.dot(after), 0.4)
    return [point[0] + middle.x * distance, point[1] + middle.y * distance]
  })
}

/** Towards +Z, from one height to another. With an `edge`, the outer edges are round. */
export function extrude(
  outline: Point[],
  holes: Point[][],
  from: number,
  to: number,
  edge = 0
): THREE.BufferGeometry {
  const vectors = (points: Point[]): THREE.Vector2[] =>
    points.map(([x, y]) => new THREE.Vector2(x, y))
  const shape = new THREE.Shape(vectors(turned(outline, true)))
  shape.holes = holes.map((hole) => new THREE.Path(vectors(turned(hole, false))))
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(to - from - edge * 2, 0.01),
    bevelEnabled: edge > 0,
    bevelThickness: edge,
    bevelSize: edge,
    bevelOffset: -edge,
    bevelSegments: 6,
  }).translate(0, 0, from + edge)
  return edge > 0 ? flatten(toCreasedNormals(geometry, 0.5)) : geometry
}

/** Smoothing the round edges also bends the light on the flat faces next to them. Undo that. */
function flatten(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const positions = geometry.getAttribute('position')
  const normals = geometry.getAttribute('normal')
  const triangle = new THREE.Triangle()
  const flat = new THREE.Vector3()
  for (let i = 0; i < positions.count; i += 3) {
    triangle.setFromAttributeAndIndices(positions, i, i + 1, i + 2).getNormal(flat)
    if (Math.abs(flat.z) < 0.999) continue
    for (let j = i; j < i + 3; j++) normals.setXYZ(j, flat.x, flat.y, flat.z)
  }
  return geometry
}

/** A smooth surface through profiles of x and y. They go up the front, and z goes down. */
export function sweep(
  depths: number[],
  profile: (z: number) => THREE.Vector2[]
): THREE.BufferGeometry {
  const rows = depths.map(profile)
  const size = rows[0].length
  const positions = rows.flatMap((row, i) => row.flatMap(({ x, y }) => [x, y, depths[i]]))
  const index: number[] = []
  for (let row = 0; row < rows.length - 1; row++) {
    for (let i = 0; i < size - 1; i++) {
      const a = row * size + i
      const b = a + size
      index.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// prettier-ignore
// The square letters printed on the machine, as strokes in a box 4 wide and 5 high, from the top
const GLYPHS: Record<string, { width: number; strokes: Point[][] }> = {
  L: { width: 4, strokes: [[[0, 0], [0, 5], [4, 5]]] },
  O: { width: 4, strokes: [[[0, 0], [4, 0], [4, 5], [0, 5], [0, 0], [4, 0]]] },
  T: { width: 4, strokes: [[[0, 0], [4, 0]], [[2, 0], [2, 5]]] },
  E: { width: 4, strokes: [[[4, 0], [0, 0], [0, 5], [4, 5]], [[0, 2.5], [3.4, 2.5]]] },
  C: { width: 4, strokes: [[[4, 0], [0, 0], [0, 5], [4, 5]]] },
  A: { width: 4, strokes: [[[0, 5], [0, 0], [4, 0], [4, 5]], [[0, 2.8], [4, 2.8]]] },
  Q: { width: 4, strokes: [[[3.6, 5], [0, 5], [0, 0], [4, 0], [4, 5], [4.6, 5]], [[2.6, 3.6], [2.6, 5]]] },
  '1': { width: 1.4, strokes: [[[0, 1], [1.4, 0], [1.4, 5]]] },
  '2': { width: 4, strokes: [[[0, 0], [4, 0], [4, 2.5], [0, 2.5], [0, 5], [4, 5]]] },
  '0': { width: 4, strokes: [[[0, 0], [4, 0], [4, 5], [0, 5], [0, 0], [4, 0]], [[0.4, 4.6], [3.6, 0.4]]] },
  '|': { width: 0, strokes: [[[0, 0], [0, 5]]] },
}

/** A plane with its lower left corner at the origin */
export function letters(
  text: string,
  height: number,
  color: string
): { geometry: THREE.BufferGeometry; texture: THREE.Texture } {
  const scale = 40
  const margin = 0.5
  const gap = 1.3
  const glyphs = [...text].map((letter) => GLYPHS[letter])
  const spaceOf = (width: number): number => width + (width === 0 ? gap * 4.8 : gap)
  const total = glyphs.reduce((sum, { width }) => sum + spaceOf(width), margin * 2)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(total * scale)
  canvas.height = (5 + margin * 2) * scale
  const context = canvas.getContext('2d')!
  context.scale(scale, scale)
  context.strokeStyle = color
  context.lineWidth = 0.6
  context.lineJoin = 'round'
  let x = margin
  for (const { width, strokes } of glyphs) {
    if (width === 0) x += gap * 1.9
    for (const stroke of strokes) {
      context.beginPath()
      for (const [u, v] of stroke) context.lineTo(x + u, margin + v)
      context.stroke()
    }
    x += width === 0 ? gap * 2.9 : width + gap
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const unit = height / 5
  const geometry = new THREE.PlaneGeometry((canvas.width / scale) * unit, (5 + margin * 2) * unit)
  geometry.translate((canvas.width / scale / 2 - margin) * unit, 2.5 * unit, 0)
  return { geometry, texture }
}
