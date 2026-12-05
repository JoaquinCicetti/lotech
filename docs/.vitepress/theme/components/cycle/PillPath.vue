<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { BATCH_STAGES, nodeById, pick, type StageId, type Text } from './cycle'
import { useLang } from './useLang'

const props = withDefaults(defineProps<{ pills?: number }>(), { pills: 3 })

const lang = useLang()
const clipId = `${useId()}-wheel`
const t = (text: Text): string => pick(text, lang.value)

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
  stills: {
    es: 'Movimiento reducido: se muestra un cuadro fijo por paso.',
    en: 'Reduced motion: one still picture per step.'
  },
  parts: {
    wheel: { es: 'Rueda, 21 ranuras', en: 'Wheel, 21 slots' },
    scale: { es: 'Balanza', en: 'Scale' },
    transfer: { es: 'Solenoide de traspaso', en: 'Transfer solenoid' },
    chute: { es: 'Rampa y caño', en: 'Chute and pipe' },
    grinder: { es: 'Molino', en: 'Grinder' },
    jar: { es: 'Frasco', en: 'Jar' },
    elevator: { es: 'Elevador', en: 'Elevator' },
    lids: { es: 'Tapas', en: 'Lids' },
    cap: { es: 'Solenoide de tapa', en: 'Cap solenoid' }
  }
} satisfies Record<string, Text | Record<string, Text>>

const captions: Record<StageId, Text> = {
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

const clamp01 = (value: number): number => Math.min(Math.max(value, 0), 1)
const ease = (value: number): number => {
  const x = clamp01(value)
  return x * x * (3 - 2 * x)
}
const span = (value: number, from: number, to: number): number => ease((value - from) / (to - from))
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k

const HOLE_X = 242
const SLOT_GAP = 20
const WHEEL_Y = 64
const PLATE_Y = 128
const CHUTE_END = { x: 360, y: 180 }
const JAR_TOP_UP = 248
const TRAVEL = 92
const JAR_H = 84
const PILL = { w: 14, h: 7 }

const doneBefore = (stage: StageId): number =>
  steps.value.slice(0, stepIndex.value).filter((item) => item.stage === stage).length

const scene = computed(() => {
  const { stage } = step.value
  const p = progress.value
  const index = stepIndex.value
  const ascensorIndex = 1
  const descargaIndex = steps.value.findIndex((item) => item.stage === 'DESCARGA')

  // The elevator: 0 at the bottom, 1 at the top
  let lift = 0
  if (stage === 'ASCENSOR') lift = ease(p)
  else if (index > ascensorIndex && index < descargaIndex) lift = 1
  else if (stage === 'DESCARGA') lift = 1 - ease(p)
  const jarTop = JAR_TOP_UP + TRAVEL * (1 - lift)
  const jarBottom = jarTop + JAR_H

  // The wheel: one slot per dose
  const turnsDone = doneBefore('DOSIF')
  const turning = stage === 'DOSIF' ? span(p, 0, 0.5) : 0
  const turned = turnsDone + turning
  const inWheel = props.pills - turnsDone - (stage === 'DOSIF' && p >= 0.5 ? 1 : 0)
  // Slot k sits k slots before the hole, counted from the next pill to drop
  const wheelPills: number[] = []
  for (let k = 0; k < Math.min(inWheel, 7); k++) wheelPills.push(HOLE_X - SLOT_GAP * (1 - turning) - SLOT_GAP * k)
  const slotOffset = (turned % 1) * SLOT_GAP

  // The pill on its way
  let moving: { x: number; y: number; angle: number } | undefined
  let plunger = 0
  if (stage === 'DOSIF' && p >= 0.5) {
    moving = { x: HOLE_X, y: lerp(WHEEL_Y, PLATE_Y - PILL.h / 2, span(p, 0.5, 0.85)), angle: 0 }
  } else if (stage === 'PESAJE') {
    moving = { x: HOLE_X, y: PLATE_Y - PILL.h / 2, angle: 0 }
  } else if (stage === 'TRASPASO') {
    plunger = 30 * (span(p, 0, 0.22) - span(p, 0.82, 1))
    const target = jarSpot(doneBefore('TRASPASO'), jarBottom)
    if (p < 0.22) {
      moving = { x: lerp(HOLE_X, 268, span(p, 0, 0.22)), y: PLATE_Y - PILL.h / 2, angle: 0 }
    } else if (p < 0.5) {
      const k = span(p, 0.22, 0.5)
      moving = { x: lerp(268, CHUTE_END.x, k), y: lerp(PLATE_Y - PILL.h / 2, CHUTE_END.y, k), angle: 30 }
    } else {
      const k = span(p, 0.5, 0.8)
      const x = k < 0.6 ? CHUTE_END.x : lerp(CHUTE_END.x, target.x, (k - 0.6) / 0.4)
      moving = { x, y: lerp(CHUTE_END.y, target.y, k), angle: lerp(90, 0, span(k, 0.6, 1)) }
    }
  }

  // The pills already in the jar, and the grinding
  const inJar = doneBefore('TRASPASO') + (stage === 'TRASPASO' && p >= 0.8 ? 1 : 0)
  let ground = 0
  if (stage === 'MOLIENDA') ground = span(p, 0.12, 0.88)
  else if (doneBefore('MOLIENDA') > 0) ground = 1
  const blade = stage === 'MOLIENDA' ? Math.cos(p * Math.PI * 18) : 1
  const jarPills: { x: number; y: number }[] = []
  for (let j = 0; j < inJar; j++) jarPills.push(jarSpot(j, jarBottom))
  if (stage === 'TRASPASO' && p >= 0.8) moving = undefined

  // The lid
  let hook = 0
  let slide = 0
  if (stage === 'CIERRE') {
    hook = 20 * (span(p, 0.05, 0.25) - span(p, 0.7, 0.9))
    slide = span(p, 0.15, 0.6)
  } else if (doneBefore('CIERRE') > 0) slide = 1

  const active = new Set<string>()
  if (stage === 'ASCENSOR' || stage === 'DESCARGA') active.add('elevator')
  if (stage === 'DOSIF' && p < 0.55) active.add('wheel')
  if (stage === 'PESAJE') active.add('scale')
  if (stage === 'TRASPASO') active.add('transfer')
  if (stage === 'MOLIENDA') active.add('grinder')
  if (stage === 'CIERRE') active.add('cap')

  return {
    jarTop,
    jarBottom,
    wheelPills,
    slotOffset,
    moving,
    plunger,
    jarPills,
    ground,
    blade,
    hook,
    slide,
    active,
    pillScale: 1 - ground
  }
})

function jarSpot(index: number, jarBottom: number): { x: number; y: number } {
  const row = Math.floor(index / 5)
  const column = index % 5
  return { x: 362 + column * 18 + (row % 2) * 9, y: jarBottom - 8 - row * 8 }
}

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
      <svg viewBox="40 22 500 418" role="img" :aria-label="t(ui.label)">
        <defs>
          <clipPath :id="clipId">
            <rect x="60" y="52" width="240" height="24" rx="6" />
          </clipPath>
        </defs>

        <!-- Wheel and its base, with the hole -->
        <g :class="['part', { on: isOn('wheel') }]">
          <rect class="body" x="60" y="52" width="240" height="24" rx="6" />
          <g :clip-path="`url(#${clipId})`">
            <rect
              v-for="k in 14"
              :key="k"
              class="slot"
              :x="HOLE_X - 7 - SLOT_GAP * (k - 2) + scene.slotOffset"
              y="56"
              width="14"
              height="16"
              rx="2"
            />
          </g>
          <text class="label" x="60" y="42">{{ t(ui.parts.wheel) }}</text>
        </g>
        <path class="metal" d="M50,80 H232 M252,80 H312" />

        <!-- Pills still in the wheel -->
        <rect
          v-for="(x, k) in scene.wheelPills"
          :key="`w${k}`"
          class="pill"
          :x="x - PILL.w / 2"
          :y="WHEEL_Y - PILL.h / 2"
          :width="PILL.w"
          :height="PILL.h"
          rx="3.5"
        />

        <!-- Scale -->
        <g :class="['part', { on: isOn('scale') }]">
          <rect class="body" x="212" y="128" width="60" height="5" rx="1.5" />
          <rect class="body" x="230" y="133" width="24" height="26" rx="3" />
          <text class="label" x="224" y="152" text-anchor="end">{{ t(ui.parts.scale) }}</text>
        </g>

        <!-- Transfer solenoid -->
        <g :class="['part', { on: isOn('transfer') }]">
          <rect class="body" x="138" y="114" width="56" height="18" rx="3" />
          <rect class="rod" :x="194" y="120" :width="6 + scene.plunger" height="6" rx="1" />
          <rect class="body" :x="198 + scene.plunger" y="114" width="5" height="16" rx="1" />
          <text class="label" x="138" y="106">{{ t(ui.parts.transfer) }}</text>
        </g>

        <!-- Chute and pipe -->
        <g class="part">
          <path class="metal thick" d="M272,132 L352,178" />
          <path class="metal" d="M352,178 V244 M368,170 V244" />
          <text class="label" x="300" y="182" text-anchor="end">{{ t(ui.parts.chute) }}</text>
        </g>

        <!-- Grinder: motor, head plate, shaft and blade -->
        <g :class="['part', { on: isOn('grinder') }]">
          <rect class="body" x="410" y="178" width="52" height="58" rx="4" />
          <rect class="body" x="336" y="236" width="138" height="8" rx="2" />
          <path class="shaft" d="M436,244 V270" />
          <path class="blade" :d="`M${436 - 16 * scene.blade},270 H${436 + 16 * scene.blade}`" />
          <text class="label" x="436" y="170" text-anchor="middle">{{ t(ui.parts.grinder) }}</text>
        </g>

        <!-- Elevator: lead screw, carriage and platform -->
        <g :class="['part', { on: isOn('elevator') }]">
          <path class="screw" d="M506,160 V430" />
          <rect class="body" x="496" :y="scene.jarBottom - 6" width="20" height="18" rx="3" />
          <rect class="body" x="338" :y="scene.jarBottom" width="168" height="7" rx="2" />
          <text class="label" x="532" y="150" text-anchor="end">{{ t(ui.parts.elevator) }}</text>
        </g>

        <!-- Jar, with what is inside -->
        <g class="jar">
          <path
            class="glass"
            :d="`M342,${scene.jarTop} V${scene.jarBottom - 6} Q342,${scene.jarBottom} 348,${scene.jarBottom} H464 Q470,${scene.jarBottom} 470,${scene.jarBottom - 6} V${scene.jarTop}`"
          />
          <rect
            v-if="scene.ground > 0"
            class="powder"
            x="345"
            :y="scene.jarBottom - 3 - 14 * scene.ground"
            width="122"
            :height="14 * scene.ground"
            rx="2"
          />
          <rect
            v-for="(spot, j) in scene.jarPills"
            v-show="scene.pillScale > 0.02"
            :key="`j${j}`"
            class="pill"
            :x="spot.x - (PILL.w / 2) * scene.pillScale"
            :y="spot.y - (PILL.h / 2) * scene.pillScale"
            :width="PILL.w * scene.pillScale"
            :height="PILL.h * scene.pillScale"
            rx="3"
          />
          <text class="label" x="406" :y="scene.jarTop + 58" text-anchor="middle">{{ t(ui.parts.jar) }}</text>
        </g>

        <!-- Lid stack, its shelf and the cap solenoid -->
        <g :class="['part', { on: isOn('cap') }]">
          <path class="metal" d="M222,343 H336" />
          <rect class="lid" x="222" y="321" width="112" height="6" rx="2" />
          <rect class="lid" x="222" y="329" width="112" height="6" rx="2" />
          <rect class="lid moving" :x="222 + 124 * scene.slide" :y="337 - 2 * scene.slide" width="112" height="6" rx="2" />
          <rect class="body" x="150" y="330" width="56" height="18" rx="3" />
          <rect class="rod" x="206" y="336" :width="6 + scene.hook" height="6" rx="1" />
          <text class="label" x="222" y="314">{{ t(ui.parts.lids) }}</text>
          <text class="label" x="150" y="366">{{ t(ui.parts.cap) }}</text>
        </g>

        <!-- The pill on its way -->
        <rect
          v-if="scene.moving"
          class="pill current"
          :x="scene.moving.x - PILL.w / 2"
          :y="scene.moving.y - PILL.h / 2"
          :width="PILL.w"
          :height="PILL.h"
          rx="3.5"
          :transform="`rotate(${scene.moving.angle} ${scene.moving.x} ${scene.moving.y})`"
        />
      </svg>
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
    <p class="note">{{ reduced ? t(ui.stills) : '' }} {{ t(ui.notToScale) }}</p>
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

.label {
  font-size: 13px;
  fill: var(--vp-c-text-2);
}

/* Narrow screens shrink the drawing, so the labels grow to stay readable */
@container (max-width: 520px) {
  .label {
    font-size: 17px;
  }
}

.body {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
}

.slot {
  fill: var(--vp-c-default-soft);
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
}

.rod {
  fill: var(--vp-c-text-3);
}

.metal,
.screw,
.shaft {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
}

.metal.thick {
  stroke-width: 3;
  stroke-linecap: round;
}

.screw {
  stroke-dasharray: 2 3;
}

.blade {
  stroke: var(--vp-c-text-2);
  stroke-width: 3;
  stroke-linecap: round;
}

.part.on .body {
  stroke: var(--vp-c-brand-1);
  fill: var(--vp-c-brand-soft);
  stroke-width: 2;
}

.part.on .label {
  fill: var(--vp-c-brand-1);
  font-weight: 600;
}

.part.on .rod,
.part.on .blade {
  fill: var(--vp-c-brand-1);
  stroke: var(--vp-c-brand-1);
}

.part.on .lid.moving {
  stroke: var(--vp-c-brand-1);
}

.glass {
  fill: none;
  stroke: var(--vp-c-text-2);
  stroke-width: 1.5;
}

.jar .label {
  fill: var(--vp-c-text-3);
}

.powder {
  fill: var(--vp-c-text-3);
  opacity: 0.55;
}

.lid {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-text-3);
  stroke-width: 1.25;
}

.pill {
  fill: #2fa4dd;
  stroke: var(--vp-c-brand-3);
  stroke-width: 1;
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
