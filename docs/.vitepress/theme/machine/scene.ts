import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
// The same file the app uses, so the two always show the same machine
import modelUrl from '../../../../app/src/renderer/src/assets/model.glb?url'

import { createShell } from '../../../../app/src/renderer/src/components/3d/coverShell'
import { createBackdrop } from './backdrop'

// Everything here is in millimetres, with Y up, like the machine's own drawings.

const PILL_BLUE = '#1292d8'
const ACTIVE_BLUE = new THREE.Color('#5cc0ee')
const RIM_BLUE = new THREE.Color('#7fcbf3')
const LAMP_OPEN = new THREE.Vector3(330, 620, 330)
const LAMP_CLOSED = new THREE.Vector3(120, 720, 330)
const WHITE = new THREE.Color('#ffffff')

const LIFT = 70
const STROKE = 20
const LID_TRAVEL = 97.5
const SLOTS = 21
const PILLS = SLOTS - 1 // the slot over the hole starts empty
const SLOT_ANGLE = (Math.PI * 2) / SLOTS
const WHEEL = new THREE.Vector3(-46.5, 222, 159)
const SLOT_RADIUS = 60
const HOLE_ANGLE = THREE.MathUtils.degToRad(-46.5)
/** Turns the slots in the model the last bit needed to line up with the hole */
const WHEEL_OFFSET = THREE.MathUtils.degToRad(1.6)
const JAR_FLOOR = 36

const PLATE = new THREE.Vector3(0, 204.5, 113)
const CHUTE = new THREE.CatmullRomCurve3(
  [
    [0, 204.5, 113],
    [0, 204.5, 93],
    [0, 204, 62],
    [0, 201, 42],
    [0, 188, 25],
    [0, 168, 18],
    [0, 135, 10]
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
)

/** The moments of the story. Scroll position 2.0 is the middle of the third one. */
const enum Beat {
  Intro,
  Lift,
  Drop,
  Weigh,
  Push,
  Repeat,
  Grind,
  Cap
}

interface Shot {
  target: [number, number, number]
  distance: number
  /** Degrees around the machine. It only ever goes one way, so the story is one orbit. */
  azimuth: number
  elevation: number
}

const SHOTS: Shot[] = [
  { target: [-50, 140, 58], distance: 1330, azimuth: 33, elevation: 27 },
  { target: [-25, 125, 45], distance: 690, azimuth: 32, elevation: 14 },
  { target: [-40, 215, 150], distance: 430, azimuth: 28, elevation: 52 },
  { target: [-5, 200, 112], distance: 300, azimuth: 20, elevation: 28 },
  { target: [0, 165, 60], distance: 480, azimuth: 8, elevation: 10 },
  { target: [-25, 165, 95], distance: 690, azimuth: 2, elevation: 38 },
  { target: [0, 150, 20], distance: 480, azimuth: -10, elevation: 8 },
  { target: [0, 80, 55], distance: 500, azimuth: -18, elevation: 36 }
]

/** The parts that light up in each moment. In the others, the blue pills are what to look at. */
const ACTIVE_PARTS: Partial<Record<Beat, string[]>> = {
  [Beat.Lift]: ['Body3005'],
  [Beat.Weigh]: ['Body1051'],
  [Beat.Push]: ['Body1020'],
  [Beat.Grind]: ['Body1017', 'Eje001'],
  [Beat.Cap]: ['Body1048', 'Body1050']
}

/** Parts that turn see-through while they would hide the pills */
const COVERS: { parts: string[]; opacity: number; beats: Beat[] }[] = [
  {
    parts: ['Body8001', 'Body1016', 'Pollera'],
    opacity: 0.22,
    beats: [Beat.Push, Beat.Repeat, Beat.Grind]
  },
  { parts: ['Body1045'], opacity: 0.12, beats: [Beat.Weigh, Beat.Push, Beat.Repeat] },
  { parts: ['Ruleta_Termoformada', 'Base_de_Dosificadora'], opacity: 0.1, beats: [Beat.Weigh] }
]

const { clamp, lerp, smoothstep } = THREE.MathUtils
const progress = (value: number, from: number, to: number): number =>
  clamp((value - from) / (to - from), 0, 1)
/** How far the action of a moment has got. The rest of the scroll moves the camera. */
const actionOf = (time: number, beat: Beat): number => progress(time, beat - 0.3, beat + 0.35)
const presence = (time: number, beat: Beat): number =>
  smoothstep(time, beat - 0.5, beat - 0.3) * (1 - smoothstep(time, beat + 0.35, beat + 0.55))

export interface Framing {
  /** Moves the machine away from the text. Fractions of the canvas, right and down. */
  intro: [number, number]
  steps: [number, number]
  /** Stands further back by this much, so the machine fits beside the text. 1 by default. */
  zoom?: number
}

export interface MachineScene {
  resize: (width: number, height: number, framing: Framing) => void
  /** `sway` turns the camera a little, in degrees */
  render: (time: number, sway: number) => void
  dispose: () => void
}

export interface SceneOptions {
  /** Draw the space around the machine. Off only to make the loading picture, see poster.ts */
  backdrop?: boolean
  /** Keeps the last frame, so it can be read back as an image */
  preserveDrawingBuffer?: boolean
}

export async function createMachineScene(
  canvas: HTMLCanvasElement,
  options: SceneOptions = {}
): Promise<MachineScene> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: options.preserveDrawingBuffer ?? false
  })
  try {
    return await build(renderer, options.backdrop ?? true)
  } catch (error) {
    renderer.dispose()
    throw error
  }
}

async function build(renderer: THREE.WebGLRenderer, hasBackdrop: boolean): Promise<MachineScene> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const model = (await loader.loadAsync(modelUrl)).scene
  model.scale.setScalar(1000)

  renderer.autoClear = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = environment.texture
  pmrem.dispose()

  const lamp = new THREE.DirectionalLight('#fff8ef', 2.1)
  lamp.target.position.set(-40, 100, 85)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(2048, 2048)
  lamp.shadow.radius = 9
  lamp.shadow.normalBias = 0.8
  Object.assign(lamp.shadow.camera, {
    left: -300,
    right: 300,
    top: 300,
    bottom: -300,
    near: 200,
    far: 1300
  })
  scene.add(lamp, lamp.target)

  // Separates the machine from the dark behind it
  const rim = new THREE.DirectionalLight('#ffffff', 2.2)
  rim.position.set(-420, 260, -380)
  const shell = createShell()
  const pageColor = getComputedStyle(renderer.domElement).getPropertyValue('--lotec-space').trim()
  const backdrop = createBackdrop(pageColor)
  scene.add(rim, model, shell.group)

  const part = (name: string): THREE.Mesh => {
    const found = model.getObjectByName(name)
    if (!found) throw new Error(`The model has no part called ${name}`)
    return found as THREE.Mesh
  }

  // Each part gets its own material, so that one can change without the others
  const materials = new Map<string, { material: THREE.MeshStandardMaterial; color: THREE.Color }>()
  const own = (name: string): void => {
    if (materials.has(name)) return
    const material = (part(name).material as THREE.MeshStandardMaterial).clone()
    part(name).material = material
    materials.set(name, { material, color: material.color.clone() })
  }
  model.traverse((object) => {
    object.castShadow = object.receiveShadow = true
    if (!(object instanceof THREE.Mesh)) return
    const steel = object.material as THREE.MeshStandardMaterial
    steel.color.set('#b4bbc1')
    steel.metalness = 0.75
    steel.roughness = 0.36
  })
  Object.values(ACTIVE_PARTS).flat().forEach(own)
  COVERS.flatMap(({ parts }) => parts).forEach(own)

  // White plastic, so that the pills stand out in their ring
  const plastic = materials.get('Ruleta_Termoformada')!
  plastic.material.metalness = 0
  plastic.material.roughness = 0.5
  plastic.color.set('#f4f7f8')

  const lidMaterial = new THREE.MeshStandardMaterial({ color: '#f1f5f7', roughness: 0.45 })
  part('Body1047').material = part('Body1049').material = lidMaterial

  // A clear jar, so that the pills can be seen inside
  const jarMaterial = new THREE.MeshStandardMaterial({
    color: '#cfe6f1',
    roughness: 0.15,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide
  })
  for (const name of ['Body1046', 'Body2007']) {
    part(name).material = jarMaterial
    part(name).castShadow = false
  }

  const pillMaterial = new THREE.MeshStandardMaterial({ color: PILL_BLUE, roughness: 0.35 })
  // The ones still in the wheel fade while the first one is on the scale
  const waitingMaterial = pillMaterial.clone()
  waitingMaterial.transparent = true
  const pillGeometry = new THREE.SphereGeometry(1, 28, 18).scale(8.6, 3.2, 4.4)
  const pills = Array.from({ length: PILLS }, (_, index) => {
    const pill = new THREE.Mesh(pillGeometry, index === 0 ? pillMaterial : waitingMaterial)
    pill.castShadow = pill.receiveShadow = true
    scene.add(pill)
    return pill
  })

  const powder = new THREE.Mesh(
    new THREE.CylinderGeometry(32.5, 31, 1, 48).translate(0, 0.5, 0),
    new THREE.MeshStandardMaterial({ color: '#7cc7ea', roughness: 1 })
  )
  scene.add(powder)

  const plungers = [addPlunger(part('Body1020'), 1.6, true), addPlunger(part('Body1048'), 0.1)]

  const wheel = part('Ruleta_Termoformada')
  scene.updateMatrixWorld(true)
  const wheelUp = new THREE.Vector3(0, 0, 1).transformDirection(wheel.matrixWorld).y
  const wheelDirection = Math.sign(wheelUp)

  const position = new THREE.Vector3()
  const tangent = new THREE.Vector3()
  const along = new THREE.Vector3(1, 0, 0)

  const placePill = (
    index: number,
    turned: number,
    lift: number,
    fall: number,
    push: number
  ): void => {
    const pill = pills[index]
    // In its slot, pointing outwards like the pills in the logo
    const angle = HOLE_ANGLE + (index + 1) * SLOT_ANGLE - turned
    position.set(
      WHEEL.x + SLOT_RADIUS * Math.cos(angle),
      WHEEL.y,
      WHEEL.z + SLOT_RADIUS * Math.sin(angle)
    )
    pill.rotation.set(0, -angle, 0)

    if (fall > 0) {
      const dropped = fall * fall
      position.x = lerp(position.x, PLATE.x, fall)
      position.y = lerp(WHEEL.y, PLATE.y, dropped)
      position.z = lerp(position.z, PLATE.z, fall)
      pill.rotation.y = lerp(-angle, Math.PI / 2, fall)
    }
    if (push > 0) {
      const slide = Math.min(push / 0.75, 1)
      CHUTE.getPointAt(slide, position)
      CHUTE.getTangentAt(slide, tangent)
      pill.quaternion.setFromUnitVectors(along, tangent)

      const landing = progress(push, 0.75, 1)
      if (landing > 0) {
        // Sunflower spacing spreads the pills over the bottom of the jar
        const layer = Math.floor(index / 10)
        const radius = 23 * Math.sqrt(((index % 10) + 0.4) / 10)
        const spread = index * 2.4
        position.x = lerp(position.x, radius * Math.cos(spread), landing)
        position.y = lerp(position.y, JAR_FLOOR + lift + 4 + layer * 6, landing * landing)
        position.z = lerp(position.z, radius * Math.sin(spread), landing)
        pill.rotation.set(0, lerp(Math.PI / 2, spread * 1.7, landing), (1 - landing) * -1.2)
      }
    }
    pill.position.copy(position)
  }

  const pose = (time: number): void => {
    const cap = actionOf(time, Beat.Cap)
    const lift = LIFT * (smoothstep(actionOf(time, Beat.Lift), 0, 1) - smoothstep(cap, 0, 0.45))
    part('Body3005').position.y = lift
    part('Frasco_FINAL_ABSOLUTO_318_v5').position.z = -lift

    // The first pill goes slowly. The others repeat its journey, a few at a time.
    const drop = actionOf(time, Beat.Drop)
    const firstPush = actionOf(time, Beat.Push)
    const others = actionOf(time, Beat.Repeat) * (PILLS + 1)
    const finished = Math.min(Math.floor(others), PILLS - 1)
    const turned =
      SLOT_ANGLE *
      (smoothstep(drop, 0, 0.5) +
        (finished === PILLS - 1 ? finished : finished + smoothstep(others - finished, 0, 0.5)))
    wheel.rotation.z = wheelDirection * (turned + WHEEL_OFFSET)

    let sweep = Math.sin(Math.PI * progress(firstPush, 0, 0.4))
    placePill(0, turned, lift, progress(drop, 0.55, 0.9), progress(firstPush, 0.1, 1))
    for (let index = 1; index < PILLS; index++) {
      const own = others - (index - 1)
      placePill(index, turned, lift, progress(own, 0.5, 0.75), progress(own, 0.95, 2))
      sweep = Math.max(sweep, Math.sin(Math.PI * progress(own, 0.85, 1.4)))
    }
    plungers[0].position.x = (sweep * STROKE) / 10

    const grind = actionOf(time, Beat.Grind)
    part('Body1017').rotation.y = smoothstep(grind, 0, 1) * Math.PI * 14
    const ground = smoothstep(grind, 0.15, 0.85)
    for (const pill of pills) {
      pill.scale.setScalar(Math.max(1 - ground, 0.001))
      pill.visible = ground < 1
    }
    powder.visible = ground > 0
    powder.position.y = JAR_FLOOR + lift + 0.5
    powder.scale.y = Math.max(ground * 13, 0.001)

    // The hook pushes the bottom lid out, and the lid slides on until it is over the jar
    const hook = STROKE * (smoothstep(cap, 0.5, 0.6) - smoothstep(cap, 0.8, 0.9))
    const slide = LID_TRAVEL * smoothstep(cap, 0.5, 0.78)
    plungers[1].position.x = hook / 10
    part('Body1050').position.x = hook
    part('Body1047').position.y = -Math.max(slide, hook)
    part('Body1047').position.z = 2.5 * progress(cap, 0.78, 0.86)
    part('Body1049').position.z = 5 * progress(cap, 0.9, 1)
  }

  const light = (time: number): void => {
    for (const { material, color } of materials.values()) material.color.copy(color)
    for (const [beat, names] of Object.entries(ACTIVE_PARTS)) {
      const strength = presence(time, Number(beat))
      if (strength === 0) continue
      for (const name of names) materials.get(name)!.material.color.lerp(ACTIVE_BLUE, strength)
    }

    // The cover clears before the first step begins
    const opened = smoothstep(time, 0.12, 0.62)
    shell.setOpacity(1 - opened)
    // Blue on the steel, but plain on the cover, which is white
    rim.color.copy(WHITE).lerp(RIM_BLUE, opened)
    rim.intensity = lerp(0.7, 2.2, opened)
    // High above the closed cover, so the edges across its front catch the light
    lamp.position.lerpVectors(LAMP_CLOSED, LAMP_OPEN, opened)
    scene.environmentIntensity = lerp(0.3, 0.42, opened)
    waitingMaterial.opacity = 1 - 0.8 * presence(time, Beat.Weigh)

    for (const { parts, opacity, beats } of COVERS) {
      const clearness = Math.max(...beats.map((beat) => presence(time, beat)))
      const isClear = clearness > 0
      for (const name of parts) {
        const { material } = materials.get(name)!
        if (material.transparent !== isClear) {
          material.transparent = isClear
          material.depthWrite = !isClear
          material.needsUpdate = true
        }
        material.opacity = lerp(1, opacity, clearness)
      }
    }
  }

  const camera = new THREE.PerspectiveCamera(30, 1, 10, 4000)
  const size = { width: 1, height: 1 }
  let framing: Framing = { intro: [0, 0], steps: [0, 0] }
  let fit = 1

  const film = (time: number, sway: number): void => {
    const from = clamp(Math.floor(time), 0, SHOTS.length - 1)
    const next = Math.min(from + 1, SHOTS.length - 1)
    const blend = THREE.MathUtils.smootherstep(time - from, 0.3, 0.75)
    const a = SHOTS[from]
    const b = SHOTS[next]
    const mix = (pick: (shot: Shot) => number): number => lerp(pick(a), pick(b), blend)

    const azimuth = THREE.MathUtils.degToRad(mix((shot) => shot.azimuth) + sway)
    const elevation = THREE.MathUtils.degToRad(mix((shot) => shot.elevation))
    const distance = mix((shot) => shot.distance) * fit
    const target = new THREE.Vector3(
      ...([0, 1, 2].map((i) => mix((s) => s.target[i])) as Shot['target'])
    )
    camera.position
      .set(
        Math.cos(elevation) * Math.cos(azimuth),
        Math.sin(elevation),
        Math.cos(elevation) * Math.sin(azimuth)
      )
      .multiplyScalar(distance)
      .add(target)
    camera.lookAt(target)

    backdrop.move((SHOTS[0].azimuth - THREE.MathUtils.radToDeg(azimuth)) / 60, time / SHOTS.length)

    const toSteps = from === Beat.Intro ? blend : 1
    const { width, height } = size
    const right = lerp(framing.intro[0], framing.steps[0], toSteps)
    const down = lerp(framing.intro[1], framing.steps[1], toSteps)
    camera.setViewOffset(width, height, -right * width, -down * height, width, height)
    backdrop.focus(right, down)
  }

  return {
    resize(width, height, newFraming) {
      size.width = width
      size.height = height
      framing = newFraming
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 768 ? 1.75 : 2))
      renderer.setSize(width, height, false)
      backdrop.resize(width / height)
      camera.aspect = width / height
      // The shots are framed for a wide screen. A narrow one has to stand further back.
      fit = Math.max(1, 1.15 / camera.aspect) * (framing.zoom ?? 1)
      camera.updateProjectionMatrix()
    },
    render(time, sway) {
      pose(time)
      light(time)
      film(time, sway)
      renderer.clear()
      if (hasBackdrop) renderer.render(backdrop.scene, backdrop.camera)
      renderer.clearDepth()
      renderer.render(scene, camera)
    },
    dispose() {
      for (const root of [scene, backdrop.scene]) {
        root.traverse((object) => {
          if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return
          object.geometry.dispose()
          object.material.map?.dispose()
          object.material.dispose()
        })
      }
      environment.dispose()
      lamp.dispose()
      renderer.dispose()
    }
  }
}

/**
 * The model has each solenoid as one mesh, in centimetres, pushing towards +X. This cuts it
 * at the back of the coil and returns a plunger that can move. The app does the same.
 */
function addPlunger(body: THREE.Mesh, reach: number, hasHead = false): THREE.Group {
  const back = -1.9
  const front = 1.1 + reach
  const source = body.geometry
  const positions = source.getAttribute('position')
  const index = source.getIndex()!
  const coil: number[] = []
  const rod: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    const isRod = triangle.some((vertex) => positions.getX(vertex) < back - 0.001)
    ;(isRod ? rod : coil).push(...triangle)
  }
  const rodGeometry = source.clone().setIndex(rod)
  body.geometry = source.clone().setIndex(coil)

  const steel = new THREE.MeshStandardMaterial({ color: '#d4d7da', metalness: 0.5, roughness: 0.3 })
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, front - back, 24), steel)
  shaft.position.set((back + front) / 2, -10, -0.72)
  shaft.rotation.z = Math.PI / 2

  const plunger = new THREE.Group()
  plunger.add(new THREE.Mesh(rodGeometry, steel), shaft)
  if (hasHead) {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.2, 0.8), steel)
    head.position.set(front, -10, -0.62)
    plunger.add(head)
  }
  plunger.traverse((object) => {
    object.castShadow = true
  })
  body.add(plunger)
  return plunger
}
