<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { BATCH_STAGES, nodeById, type StageId } from './cycle'
import { useLocale, useLocalize, type Localized } from '../../i18n'

const props = withDefaults(defineProps<{ pills?: number }>(), { pills: 3 })

const locale = useLocale()
const t = useLocalize()

const ui = {
  label: {
    es: 'Vista lateral esquemática de la máquina siguiendo un lote',
    en: 'Schematic side view of the machine following one batch'
  },
  play: { es: 'Reproducir', en: 'Play' },
  pause: { es: 'Pausar', en: 'Pause' },
  back: { es: 'Paso anterior', en: 'Previous step' },
  next: { es: 'Paso siguiente', en: 'Next step' },
  restart: { es: 'Reiniciar', en: 'Restart' },
  pill: { es: 'Pastilla', en: 'Pill' },
  of: { es: 'de', en: 'of' },
  step: { es: 'Paso', en: 'Step' },
  notToScale: {
    es: 'Los tiempos de la animación no son reales: el gráfico de tiempos de más abajo usa los del firmware.',
    en: 'The animation is not to scale: the timing chart below uses the firmware’s times.'
  },
  scale: {
    es: 'Vista lateral a escala, con las medidas del modelo 3D; en línea de trazos, lo que queda detrás.',
    en: 'Side view to scale, from the 3D model’s measurements; dashed lines are parts behind.'
  },
  stills: {
    es: 'Movimiento reducido: se muestra un cuadro fijo por paso.',
    en: 'Reduced motion: one still picture per step.'
  },
  parts: {
    wheel: { es: 'Rueda dosificadora', en: 'Dosing wheel' },
    top: { es: 'Rueda vista desde arriba', en: 'Wheel seen from above' },
    scale: { es: 'Balanza', en: 'Scale' },
    transfer: { es: 'Solenoide de traspaso', en: 'Transfer solenoid' },
    chute: { es: 'Rampa y caño', en: 'Chute and pipe' },
    grinder: { es: 'Molino', en: 'Grinder' },
    jar: { es: 'Frasco', en: 'Jar' },
    elevator: { es: 'Elevador', en: 'Elevator' },
    lids: { es: 'Tapas', en: 'Lids' },
    cap: { es: 'Solenoide de tapa', en: 'Cap solenoid' }
  }
} satisfies Record<string, Localized | Record<string, Localized>>

const captions: Record<StageId, Localized> = {
  INICIO: {
    es: 'El frasco vacío espera abajo. La app envía START.',
    en: 'The empty jar waits at the bottom. The app sends START.'
  },
  ASCENSOR: {
    es: 'El elevador sube el frasco hasta cerrarlo contra el molino. Para cuando el sensor lo ve arriba.',
    en: 'The elevator lifts the jar until it closes against the grinder. It stops when the sensor sees it at the top.'
  },
  DOSIF: {
    es: 'La rueda gira una ranura y la pastilla cae por el agujero sobre el plato.',
    en: 'The wheel turns one slot and the pill falls through the hole onto the plate.'
  },
  PESAJE: {
    es: 'La celda de carga pesa la pastilla hasta que la lectura se estabiliza, o hasta 2 s.',
    en: 'The load cell weighs the pill until the reading settles, or for up to 2 s.'
  },
  TRASPASO: {
    es: 'El solenoide empuja la pastilla: baja por la rampa y el caño hasta el frasco.',
    en: 'The solenoid pushes the pill: it goes down the chute and the pipe into the jar.'
  },
  MOLIENDA: {
    es: 'Con el lote completo, el molino convierte las pastillas en polvo.',
    en: 'With the batch complete, the grinder turns the pills into powder.'
  },
  DESCARGA: {
    es: 'El elevador baja el frasco hasta que el sensor lo ve abajo.',
    en: 'The elevator lowers the jar until the sensor sees it at the bottom.'
  },
  CIERRE: {
    es: 'El solenoide de tapa empuja la tapa de abajo de la pila, que se desliza sobre el frasco.',
    en: 'The cap solenoid pushes the bottom lid out of the stack, and it slides over the jar.'
  },
  RETIRO: {
    es: 'El lote está listo. La máquina espera que alguien retire el frasco y presione reset.',
    en: 'The batch is ready. The machine waits for someone to take the jar and press reset.'
  },
  ERROR: { es: '', en: '' }
}

// ------------------------------------------------------------------ the script of one batch

interface Step {
  stage: StageId
  pill?: number
  duration: number
  start: number
}

/** Seconds of animation per stage. Not the machine's times. */
const LENGTH: Partial<Record<StageId, number>> = {
  INICIO: 1.2,
  ASCENSOR: 1.8,
  DOSIF: 1.6,
  PESAJE: 1.1,
  TRASPASO: 1.7,
  MOLIENDA: 2.4,
  DESCARGA: 1.8,
  CIERRE: 2,
  RETIRO: 1.5
}

/** Where in a step its still picture is taken */
const STILL: Partial<Record<StageId, number>> = {
  INICIO: 0,
  ASCENSOR: 1,
  DOSIF: 1,
  PESAJE: 0.5,
  TRASPASO: 0.42,
  MOLIENDA: 0.55,
  DESCARGA: 1,
  CIERRE: 0.62,
  RETIRO: 1
}

const steps = computed<Step[]>(() => {
  const list: Step[] = []
  let start = 0
  const push = (stage: StageId, pill?: number): void => {
    const duration = LENGTH[stage]!
    list.push({ stage, pill, duration, start })
    start += duration
  }
  push('INICIO')
  push('ASCENSOR')
  for (let pill = 1; pill <= props.pills; pill++) {
    push('DOSIF', pill)
    push('PESAJE', pill)
    push('TRASPASO', pill)
  }
  for (const stage of ['MOLIENDA', 'DESCARGA', 'CIERRE', 'RETIRO'] as StageId[]) push(stage)
  return list
})
const total = computed(() => steps.value.at(-1)!.start + steps.value.at(-1)!.duration)

const time = ref(0)
const playing = ref(false)
const reduced = ref(false)

const stepIndex = computed(() => {
  const list = steps.value
  for (let index = list.length - 1; index >= 0; index--) if (time.value >= list[index].start) return index
  return 0
})
const step = computed(() => steps.value[stepIndex.value])
const progress = computed(() => Math.min(Math.max((time.value - step.value.start) / step.value.duration, 0), 1))

// ------------------------------------------------------------------ the picture at one moment

/*
 * Everything below is drawn to scale, in millimetres, from the same numbers as the landing
 * page's 3D scene (`machine/scene.ts`) and the bounding boxes of the parts in `model.glb`.
 * The view is from the side: Z runs left to right and Y up. SVG's y grows downwards, so the
 * drawing is flipped with `scale(1, -1)` and every height below is the machine's own Y.
 */

const WHEEL = { z: 159, y: 222 }
const SLOTS = 21
const SLOT_ANGLE = (Math.PI * 2) / SLOTS
const SLOT_RADIUS = 60
const HOLE_ANGLE = (-46.5 * Math.PI) / 180
/** Where the hole is, seen from the side: the wheel centre plus the slot radius at -46.5° */
const HOLE_Z = WHEEL.z + SLOT_RADIUS * Math.sin(HOLE_ANGLE)
const PLATE = { z: 113, y: 204.5 }
const CHUTE_POINTS: [number, number][] = [
  [113, 204.5],
  [93, 204.5],
  [62, 204],
  [42, 201],
  [25, 188],
  [18, 168],
  [10, 135]
]
const JAR_FLOOR = 36
const LIFT = 70
const STROKE = 20
const LID_TRAVEL = 97.5
const LID_Z = 97.5 // the middle of the lid stack, 58.5 to 136.5
const PILL = { rz: 4.4, ry: 3.2 }

/** A Catmull-Rom curve through the chute points, walked by length, like THREE.CatmullRomCurve3 */
const chuteSamples = (() => {
  const pts = CHUTE_POINTS
  const at = (i: number): [number, number] => pts[Math.min(Math.max(i, 0), pts.length - 1)]
  const out: [number, number][] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let s = 0; s < 1; s += 0.05) {
      const s2 = s * s
      const s3 = s2 * s
      const point = [0, 1].map(
        (k) =>
          0.5 *
          (2 * p1[k] + (-p0[k] + p2[k]) * s + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * s2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * s3)
      ) as [number, number]
      out.push(point)
    }
  }
  out.push(pts[pts.length - 1])
  const lengths = [0]
  for (let i = 1; i < out.length; i++) lengths.push(lengths[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]))
  return { out, lengths, total: lengths[lengths.length - 1] }
})()

const chutePath = chuteSamples.out.map(([z, y], i) => `${i ? 'L' : 'M'}${z.toFixed(1)},${y.toFixed(1)}`).join(' ')

function chuteAt(fraction: number): { z: number; y: number; angle: number } {
  const target = clamp01(fraction) * chuteSamples.total
  const { out, lengths } = chuteSamples
  let i = 1
  while (i < lengths.length - 1 && lengths[i] < target) i++
  const k = (target - lengths[i - 1]) / Math.max(lengths[i] - lengths[i - 1], 1e-6)
  const z = lerp(out[i - 1][0], out[i][0], k)
  const y = lerp(out[i - 1][1], out[i][1], k)
  const angle = (Math.atan2(out[i][1] - out[i - 1][1], out[i][0] - out[i - 1][0]) * 180) / Math.PI
  return { z, y, angle }
}

const clamp01 = (value: number): number => Math.min(Math.max(value, 0), 1)
const ease = (value: number): number => {
  const x = clamp01(value)
  return x * x * (3 - 2 * x)
}
const span = (value: number, from: number, to: number): number => ease((value - from) / (to - from))
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k

/** Where pill number `index` lies on the jar floor, with the jar at `lift` */
function jarSpot(index: number, lift: number): { z: number; y: number } {
  const layer = Math.floor(index / 6)
  const column = index % 6
  return { z: -20 + column * 8 + (layer % 2) * 4, y: JAR_FLOOR + lift + 4 + layer * 6 }
}

const doneBefore = (stage: StageId): number =>
  steps.value.slice(0, stepIndex.value).filter((item) => item.stage === stage).length

const scene = computed(() => {
  const { stage } = step.value
  const p = progress.value
  const index = stepIndex.value
  const descargaIndex = steps.value.findIndex((item) => item.stage === 'DESCARGA')

  // The elevator lifts the jar by LIFT until it closes against the grinder's skirt
  let up = 0
  if (stage === 'ASCENSOR') up = ease(p)
  else if (index > 1 && index < descargaIndex) up = 1
  else if (stage === 'DESCARGA') up = 1 - ease(p)
  const lift = LIFT * up

  // The wheel turns one slot per dose
  const turnsDone = doneBefore('DOSIF')
  const turning = stage === 'DOSIF' ? span(p, 0, 0.5) : 0

  // The pill on its way
  let moving: { z: number; y: number; angle: number } | undefined
  let push = 0
  if (stage === 'DOSIF' && p >= 0.5) {
    const k = span(p, 0.5, 0.85)
    moving = { z: lerp(HOLE_Z, PLATE.z, k), y: lerp(WHEEL.y, PLATE.y, k), angle: 0 }
  } else if (stage === 'PESAJE') {
    moving = { ...PLATE, angle: 0 }
  } else if (stage === 'TRASPASO') {
    push = STROKE * (span(p, 0, 0.12) - span(p, 0.8, 1))
    const landing = jarSpot(doneBefore('TRASPASO'), lift)
    if (p < 0.62) moving = chuteAt(span(p, 0.04, 0.62))
    else if (p < 0.85) {
      const k = span(p, 0.62, 0.85)
      moving = { z: lerp(10, landing.z, k), y: lerp(135, landing.y, k * k), angle: lerp(-75, 0, k) }
    }
  }

  // Pills in the jar, and the grinding
  const inJar = doneBefore('TRASPASO') + (stage === 'TRASPASO' && p >= 0.85 ? 1 : 0)
  const jarPills: { z: number; y: number }[] = []
  for (let j = 0; j < inJar; j++) jarPills.push(jarSpot(j, lift))
  let ground = 0
  if (stage === 'MOLIENDA') ground = span(p, 0.12, 0.88)
  else if (doneBefore('MOLIENDA') > 0) ground = 1
  const blade = stage === 'MOLIENDA' ? Math.cos(p * Math.PI * 18) : 1

  // The hook pushes the bottom lid out, and it slides on until it is over the jar
  let hook = 0
  let slide = 0
  let drop = 0
  if (stage === 'CIERRE') {
    hook = STROKE * (span(p, 0.05, 0.25) - span(p, 0.7, 0.85))
    slide = span(p, 0.12, 0.62)
    drop = span(p, 0.78, 0.95)
  } else if (doneBefore('CIERRE') > 0) {
    slide = 1
    drop = 1
  }

  // The wheel, from above: slots and pills turn together, the hole stays
  const slotAngles = Array.from({ length: SLOTS }, (_, j) => HOLE_ANGLE + (j - turning) * SLOT_ANGLE)
  // Before a dose the next pill waits one slot before the hole; the turn brings it over the hole
  const loaded = props.pills - turnsDone
  const dropped = stage === 'DOSIF' && p >= 0.5 ? 1 : 0
  const wheelPills: number[] = []
  for (let k = dropped; k < loaded; k++) wheelPills.push(HOLE_ANGLE + (k + 1 - turning) * SLOT_ANGLE)

  const active = new Set<string>()
  if (stage === 'ASCENSOR' || stage === 'DESCARGA') active.add('elevator')
  if (stage === 'DOSIF' && p < 0.55) active.add('wheel')
  if (stage === 'PESAJE') active.add('scale')
  if (stage === 'TRASPASO') active.add('transfer')
  if (stage === 'MOLIENDA') active.add('grinder')
  if (stage === 'CIERRE') active.add('cap')

  return { lift, moving, push, jarPills, ground, blade, hook, slide, drop, slotAngles, wheelPills, active, pillScale: 1 - ground }
})

/** The top view of the wheel, in the corner: Z to the right, X downwards, at a smaller scale */
const INSET = { z: 282, y: 268, scale: 0.4 }
const inset = (angle: number, radius = SLOT_RADIUS): { x: number; y: number } => ({
  x: INSET.z + INSET.scale * radius * Math.sin(angle),
  y: -INSET.y + INSET.scale * radius * Math.cos(angle)
})

interface Callout {
  id: string
  part: string
  text: Localized
  side: 'left' | 'right'
  y: number
  /** The point on the part the leader goes to, which can move with the jar */
  to: (lift: number) => [number, number]
}

const CALLOUTS: Callout[] = [
  { id: 'wheel', part: 'wheel', text: ui.parts.wheel, side: 'right', y: 230, to: () => [232, 224] },
  { id: 'transfer', part: 'transfer', text: ui.parts.transfer, side: 'right', y: 208, to: () => [188, 207] },
  { id: 'scale', part: 'scale', text: ui.parts.scale, side: 'right', y: 186, to: () => [119, 193] },
  { id: 'chute', part: 'transfer', text: ui.parts.chute, side: 'right', y: 152, to: () => [20, 162] },
  { id: 'lids', part: 'cap', text: ui.parts.lids, side: 'right', y: 130, to: () => [139, 125] },
  { id: 'cap', part: 'cap', text: ui.parts.cap, side: 'right', y: 104, to: () => [208, 104] },
  { id: 'grinder', part: 'grinder', text: ui.parts.grinder, side: 'left', y: 252, to: () => [-36, 252] },
  { id: 'jar', part: 'jar', text: ui.parts.jar, side: 'left', y: 70, to: (lift) => [-37.5, 62 + lift] },
  { id: 'elevator', part: 'elevator', text: ui.parts.elevator, side: 'left', y: 24, to: (lift) => [-45, 25 + lift] }
]
const LABEL_RIGHT = 246
const LABEL_LEFT = -96

// ------------------------------------------------------------------ playing

const stillTime = (index: number): number => {
  const item = steps.value[index]
  return item.start + item.duration * Math.min(STILL[item.stage] ?? 1, 0.98)
}

function goTo(index: number): void {
  playing.value = false
  const clamped = Math.min(Math.max(index, 0), steps.value.length - 1)
  time.value = stillTime(clamped)
}

function toggle(): void {
  if (reduced.value) return
  if (time.value >= total.value - 0.001) time.value = 0
  playing.value = !playing.value
}

function restart(): void {
  time.value = reduced.value ? stillTime(0) : 0
  playing.value = false
}

function jumpToStage(stage: StageId): void {
  const index = steps.value.findIndex((item) => item.stage === stage)
  if (index >= 0) goTo(index)
}

let frame = 0
let last = 0
let media: MediaQueryList | undefined
const onMotion = (): void => {
  reduced.value = !!media?.matches
  if (reduced.value) {
    playing.value = false
    time.value = stillTime(stepIndex.value)
  }
}

onMounted(() => {
  media = window.matchMedia('(prefers-reduced-motion: reduce)')
  onMotion()
  media.addEventListener('change', onMotion)
  const tick = (now: number): void => {
    const delta = last ? Math.min((now - last) / 1000, 0.1) : 0
    last = now
    if (playing.value) {
      time.value = Math.min(time.value + delta, total.value)
      if (time.value >= total.value) playing.value = false
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  media?.removeEventListener('change', onMotion)
})

const isOn = (part: string): boolean => scene.value.active.has(part)
const stageName = (id: StageId): string => t(nodeById(id).name)
</script>

<template>
  <div class="pill-path">
    <ol class="stages" :aria-label="t(ui.label)">
      <li v-for="id in BATCH_STAGES" :key="id">
        <button
          type="button"
          :class="{ current: step.stage === id }"
          :aria-current="step.stage === id ? 'step' : undefined"
          @click="jumpToStage(id)"
        >
          <code>{{ id }}</code>
        </button>
      </li>
    </ol>

    <div class="frame">
      <svg viewBox="-150 -318 500 332" role="img" :aria-label="t(ui.label)">
        <!-- The machine, in millimetres, with Y up -->
        <g transform="scale(1,-1)">
          <!-- Structure, drawn faintly: it holds the parts but does not move -->
          <g class="structure">
            <rect x="-90" y="-2" width="355" height="15" rx="1.5" />
            <rect x="-78" y="-8.8" width="14" height="6.8" />
            <rect x="239" y="-8.8" width="14" height="6.8" />
            <rect x="-70" y="13" width="20" height="259" />
            <rect x="50" y="13" width="20" height="259" />
            <rect x="-50" y="252.4" width="100" height="20" />
            <rect x="-55" y="236" width="110" height="8" />
            <rect x="70" y="13" width="135" height="149" rx="2" />
          </g>

          <!-- Behind the jar: the elevator's guide rods, screw and ends -->
          <g :class="['behind', { on: isOn('elevator') }]">
            <rect x="-36.4" y="1" width="5.8" height="168" />
            <rect x="30.6" y="1" width="5.8" height="168" />
            <path class="screw" d="M0,8 V140" />
            <rect x="-50" y="8" width="100" height="20" rx="1.5" />
            <rect x="-50" y="140" width="100" height="22" rx="1.5" />
          </g>

          <!-- Behind the dosing unit: the wheel motor and the load cell support -->
          <g class="behind">
            <rect x="138" y="162" width="42" height="50" rx="2" />
            <rect x="106.7" y="162" width="12.5" height="25.5" />
          </g>

          <!-- Lid stack: two guides and two lids -->
          <g :class="['part', { on: isOn('cap') }]">
            <rect class="guide" x="56" y="103" width="22" height="43" />
            <rect class="guide" x="117" y="103" width="22" height="43" />
            <rect class="lid" x="58.5" :y="101 - 5 * scene.drop" width="78" height="5" rx="1.5" />
            <rect
              class="lid moving"
              :x="58.5 - Math.max(LID_TRAVEL * scene.slide, scene.hook)"
              y="96"
              width="78"
              height="5"
              rx="1.5"
            />
            <rect class="body" x="156" y="96" width="52" height="15" rx="2" />
            <rect class="rod" :x="136.6 - scene.hook" y="96" width="19.4" height="10.5" rx="1" />
          </g>

          <!-- Grinder: motor, housing, skirt, shaft and blade -->
          <g :class="['part', { on: isOn('grinder') }]">
            <rect class="body" x="-36.9" y="281.9" width="73.8" height="2.3" />
            <rect class="body" x="-36.2" y="217.2" width="72.4" height="64.7" rx="3" />
            <rect class="body" x="-28.5" y="172.2" width="52.7" height="45" rx="2" />
            <rect class="body" x="-43.4" y="161.9" width="86.8" height="10.3" rx="2" />
            <rect class="shaft" x="-4" y="117.8" width="8" height="44.1" />
            <rect
              class="blade"
              :x="-31 * Math.abs(scene.blade)"
              y="115.6"
              :width="Math.max(62 * Math.abs(scene.blade), 2)"
              height="4"
              rx="1.5"
            />
          </g>

          <!-- Jar on the elevator platform -->
          <g :transform="`translate(0, ${scene.lift})`">
            <rect
              v-if="scene.ground > 0"
              class="powder"
              x="-33"
              :y="JAR_FLOOR"
              width="66"
              :height="13 * scene.ground"
              rx="2"
            />
            <path class="glass" d="M-37.5,96 V39 Q-37.5,35 -33.5,35 H33.5 Q37.5,35 37.5,39 V96" />
            <rect class="glass-base" x="-33.5" y="29" width="67" height="6" rx="1.5" />
            <g :class="['part', { on: isOn('elevator') }]">
              <rect class="body" x="-45" y="21.1" width="90" height="8" rx="1.5" />
            </g>
          </g>
          <ellipse
            v-for="(spot, j) in scene.jarPills"
            v-show="scene.pillScale > 0.02"
            :key="`j${j}`"
            class="pill"
            :cx="spot.z"
            :cy="spot.y"
            :rx="PILL.rz * scene.pillScale"
            :ry="PILL.ry * scene.pillScale"
          />

          <!-- Chute and pipe, from the plate down into the jar -->
          <path class="chute" :d="chutePath" />
          <path class="chute-line" :d="chutePath" />

          <!-- Scale: plate and load cell, under the chute's see-through cover -->
          <g :class="['part', { on: isOn('scale') }]">
            <rect class="body" x="106.8" y="187.5" width="12.5" height="12.5" rx="1" />
            <rect class="body" x="95" y="200" width="35.5" height="1.5" />
          </g>
          <rect class="cover" x="54.6" y="198.4" width="78.5" height="15.6" rx="2" />

          <!-- Transfer solenoid and its plunger -->
          <g :class="['part', { on: isOn('transfer') }]">
            <rect class="body" x="136" y="199" width="52" height="15" rx="2" />
            <rect class="rod" :x="130 - scene.push" y="203" :width="6 + scene.push" height="3" />
            <rect class="rod" :x="128 - scene.push" y="200.5" width="2.5" height="8" rx="0.5" />
          </g>

          <!-- Dosing base with the hole, and the wheel seen edge-on -->
          <g :class="['part', { on: isOn('wheel') }]">
            <path
              class="body"
              :d="`M73.5,214 H${HOLE_Z - 6} M${HOLE_Z + 6},214 H244.5 V230.2 M73.5,214 V230.2`"
            />
            <rect class="body" x="84.9" y="217" width="147.6" height="12" rx="2" />
            <rect class="rod" x="156.6" y="212" width="4.9" height="13.5" />
          </g>

          <!-- The pill on its way -->
          <ellipse
            v-if="scene.moving"
            class="pill current"
            :cx="scene.moving.z"
            :cy="scene.moving.y"
            :rx="PILL.rz + 1"
            :ry="PILL.ry"
            :transform="`rotate(${scene.moving.angle} ${scene.moving.z} ${scene.moving.y})`"
          />
        </g>

        <!-- The wheel from above, in the corner, so its turn can be seen -->
        <g :class="['inset', 'part', { on: isOn('wheel') }]">
          <circle class="body" :cx="INSET.z" :cy="-INSET.y" :r="INSET.scale * 74" />
          <circle class="hole" v-bind="{ cx: inset(HOLE_ANGLE).x, cy: inset(HOLE_ANGLE).y }" r="3.6" />
          <circle
            v-for="(angle, j) in scene.slotAngles"
            :key="`s${j}`"
            class="slot"
            :cx="inset(angle).x"
            :cy="inset(angle).y"
            r="2.2"
          />
          <circle
            v-for="(angle, k) in scene.wheelPills"
            :key="`p${k}`"
            class="pill"
            :cx="inset(angle).x"
            :cy="inset(angle).y"
            r="2.4"
          />
          <circle class="rod" :cx="INSET.z" :cy="-INSET.y" r="2" />
          <text class="label small" :x="INSET.z + 32" :y="-INSET.y - 36" text-anchor="end">{{ t(ui.parts.top) }}</text>
        </g>

        <!-- Labels, with leaders to their parts -->
        <g
          v-for="(callout, n) in CALLOUTS"
          :key="callout.id"
          :class="['callout', { on: isOn(callout.part) }]"
        >
          <path
            class="leader"
            :d="`M${callout.side === 'right' ? LABEL_RIGHT - 3 : LABEL_LEFT + 3},${-callout.y - 3} L${callout.to(scene.lift)[0]},${-callout.to(scene.lift)[1]}`"
          />
          <circle class="anchor" :cx="callout.to(scene.lift)[0]" :cy="-callout.to(scene.lift)[1]" r="1.4" />
          <text
            class="label callout-text"
            :x="callout.side === 'right' ? LABEL_RIGHT : LABEL_LEFT"
            :y="-callout.y"
            :text-anchor="callout.side === 'right' ? 'start' : 'end'"
          >
            {{ t(callout.text) }}
          </text>
          <g class="callout-number">
            <circle :cx="callout.side === 'right' ? LABEL_RIGHT + 6 : LABEL_LEFT - 6" :cy="-callout.y - 3" r="8.5" />
            <text :x="callout.side === 'right' ? LABEL_RIGHT + 6 : LABEL_LEFT - 6" :y="-callout.y + 1.2" text-anchor="middle">
              {{ n + 1 }}
            </text>
          </g>
        </g>
      </svg>
      <ol class="key">
        <li v-for="callout in CALLOUTS" :key="callout.id" :class="{ on: isOn(callout.part) }">{{ t(callout.text) }}</li>
      </ol>
    </div>

    <div class="controls">
      <button v-if="!reduced" type="button" class="primary" @click="toggle">
        {{ playing ? t(ui.pause) : t(ui.play) }}
      </button>
      <button type="button" :aria-label="t(ui.back)" :disabled="stepIndex === 0" @click="goTo(stepIndex - 1)">
        ← <span class="wide-only">{{ t(ui.back) }}</span>
      </button>
      <button
        type="button"
        :aria-label="t(ui.next)"
        :disabled="stepIndex === steps.length - 1"
        @click="goTo(stepIndex + 1)"
      >
        <span class="wide-only">{{ t(ui.next) }}</span> →
      </button>
      <button type="button" @click="restart">{{ t(ui.restart) }}</button>
      <span class="counter">{{ t(ui.step) }} {{ stepIndex + 1 }}/{{ steps.length }}</span>
    </div>

    <p class="caption" aria-live="polite">
      <code>{{ step.stage }}</code>
      <strong>{{ stageName(step.stage) }}</strong>
      <span v-if="step.pill" class="pill-count"> · {{ t(ui.pill) }} {{ step.pill }} {{ t(ui.of) }} {{ props.pills }}</span>
      <br />
      {{ t(captions[step.stage]) }}
    </p>
    <p class="note">{{ reduced ? t(ui.stills) : '' }} {{ t(ui.scale) }} {{ t(ui.notToScale) }}</p>
  </div>
</template>

<style scoped>
.pill-path {
  container-type: inline-size;
  margin: 24px 0;
}

.stages {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0 0 8px;
  padding: 0;
  list-style: none;
}

.stages li {
  margin: 0;
}

.stages button {
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  padding: 1px 8px;
  background: var(--vp-c-bg);
  cursor: pointer;
}

.stages code {
  font-size: 11px;
  background: none;
  padding: 0;
  color: var(--vp-c-text-2);
}

.stages button.current {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.stages button.current code {
  color: var(--vp-c-white);
}

.dark .stages button.current code {
  color: var(--vp-c-black);
}

.frame {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  padding: 8px;
}

svg {
  display: block;
  width: 100%;
  height: auto;
  font-family: var(--vp-font-family-base);
}

/* One stroke width for every outline. The drawing is in millimetres, about 1.4 px each. */
svg * {
  vector-effect: non-scaling-stroke;
}

.structure rect {
  fill: var(--vp-c-text-3);
  fill-opacity: 0.06;
  stroke: var(--vp-c-text-3);
  stroke-opacity: 0.35;
  stroke-width: 1;
}

.behind rect {
  fill: var(--vp-c-text-3);
  fill-opacity: 0.08;
  stroke: var(--vp-c-text-3);
  stroke-opacity: 0.55;
  stroke-width: 1;
  stroke-dasharray: 3 2;
}

.behind .screw {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-opacity: 0.6;
  stroke-width: 1;
  stroke-dasharray: 2 2;
}

.body {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-text-2);
  stroke-width: 1.25;
}

path.body {
  fill: none;
}

.rod,
.shaft {
  fill: var(--vp-c-text-3);
  stroke: none;
}

.blade {
  fill: var(--vp-c-text-2);
}

.guide {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
}

.lid {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-text-2);
  stroke-width: 1.25;
}

.cover {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
  stroke-dasharray: 4 3;
}

.chute {
  vector-effect: none;
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-opacity: 0.28;
  stroke-width: 9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.chute-line {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.glass {
  fill: var(--vp-c-bg);
  fill-opacity: 0.35;
  stroke: var(--vp-c-text-2);
  stroke-width: 1.25;
}

.glass-base {
  fill: var(--vp-c-text-3);
  fill-opacity: 0.25;
  stroke: none;
}

.powder {
  fill: var(--vp-c-text-3);
  opacity: 0.55;
}

.pill {
  fill: #2fa4dd;
  stroke: var(--vp-c-brand-3);
  stroke-width: 1;
}

.hole {
  fill: var(--vp-c-text-1);
  stroke: none;
}

.slot {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
}

.part.on .body,
.part.on .lid.moving {
  stroke: var(--vp-c-brand-1);
  fill: var(--vp-c-brand-soft);
  stroke-width: 2;
}

.part.on .rod,
.part.on .blade,
.part.on .shaft {
  fill: var(--vp-c-brand-1);
}

.behind.on rect {
  stroke: var(--vp-c-brand-1);
  stroke-opacity: 0.8;
}

.label {
  font-size: 9.5px;
  fill: var(--vp-c-text-2);
}

.label.small {
  font-size: 8.5px;
  fill: var(--vp-c-text-3);
}

.leader {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 0.75;
  stroke-opacity: 0.8;
}

.anchor {
  fill: var(--vp-c-text-3);
}

.callout.on .label {
  fill: var(--vp-c-brand-1);
  font-weight: 600;
}

.callout.on .leader {
  stroke: var(--vp-c-brand-1);
}

.callout.on .anchor {
  fill: var(--vp-c-brand-1);
}

.callout-number {
  display: none;
}

.callout-number circle {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
}

.callout-number text {
  font-size: 11px;
  font-weight: 600;
  fill: var(--vp-c-text-2);
}

.callout.on .callout-number circle {
  fill: var(--vp-c-brand-1);
  stroke: var(--vp-c-brand-1);
}

.callout.on .callout-number text {
  fill: var(--vp-c-white);
}

.dark .callout.on .callout-number text {
  fill: var(--vp-c-black);
}

.key {
  display: none;
  margin: 8px 4px 2px;
  padding-left: 22px;
  font-size: 13px;
  color: var(--vp-c-text-2);
  columns: 2;
  column-gap: 16px;
}

.key li {
  margin: 0;
}

.key li.on {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

/* On a phone the drawing is too small for words, so the labels become numbers with a key */
@container (max-width: 560px) {
  .callout-text {
    display: none;
  }
  .callout-number {
    display: inline;
  }
  .key {
    display: block;
  }
  .label.small {
    font-size: 13px;
  }
}

.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

.controls button {
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 4px 12px;
  font-size: 14px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  cursor: pointer;
}

.controls button:hover:not(:disabled) {
  border-color: var(--vp-c-brand-1);
}

.controls button:disabled {
  opacity: 0.45;
  cursor: default;
}

.controls button.primary {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-white);
  min-width: 96px;
}

.dark .controls button.primary {
  color: var(--vp-c-black);
}

.counter {
  margin-left: auto;
  font-size: 13px;
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
}

.caption {
  margin: 10px 0 0;
  min-height: 3.4em;
}

.caption code {
  margin-right: 6px;
}

.pill-count {
  color: var(--vp-c-text-2);
}

.note {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--vp-c-text-3);
}

@media (max-width: 480px) {
  .wide-only {
    display: none;
  }
}
</style>
