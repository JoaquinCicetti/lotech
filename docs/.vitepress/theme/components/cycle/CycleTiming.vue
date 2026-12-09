<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, useId } from 'vue'
import {
  BATCH_STAGES,
  DOSE_TURN_MS,
  ESTIMATES,
  PARTS,
  defaultSettings,
  layOutBatch,
  nodeById,
  seconds,
  type Row,
  type Segment,
  type StageId,
  type TimingSettings
} from './cycle'
import { useLocale, useLocalize, type Localized } from '../../i18n'

const locale = useLocale()
const uid = useId()
const t = useLocalize()

const ui = {
  chart: { es: 'Gráfico de tiempos de un lote', en: 'Timing chart of one batch' },
  stage: { es: 'Etapa', en: 'Stage' },
  total: { es: 'Lote completo', en: 'Whole batch' },
  perPill: { es: 'por pastilla', en: 'per pill' },
  pillsWord: { es: 'pastillas', en: 'pills' },
  pillWord: { es: 'pastilla', en: 'pill' },
  alsoEstimated: {
    es: (turn: string, tare: string, pause: number) =>
      `También estimados: el giro de la rueda (${turn}, calculado del perfil del motor) y la tara tras cada pastilla menos la última (unos ${tare}, que frena todo el programa). Fijos: los ${pause} ms de espera antes de la tara.`,
    en: (turn: string, tare: string, pause: number) =>
      `Also estimated: the wheel turn (${turn}, worked out from the motor profile) and the tare after every pill but the last (about ${tare}, which holds up the whole program). Fixed: the ${pause} ms wait before the tare.`
  },
  estimatedPart: { es: 'estimado', en: 'estimated' },
  fixed: { es: 'Temporizador fijo del firmware', en: 'Fixed firmware timer' },
  estimate: {
    es: 'Hasta que un sensor avisa, o calculado: estimado',
    en: 'Until a sensor says so, or worked out: estimated'
  },
  pills: { es: 'Pastillas en el lote', en: 'Pills in the batch' },
  settings: { es: 'Ajustes del firmware', en: 'Firmware settings' },
  estimates: { es: 'Estimaciones (dependen de la máquina)', en: 'Estimates (depend on the machine)' },
  reset: { es: 'Volver a los valores por defecto', en: 'Back to the defaults' },
  table: { es: 'Ver como tabla', en: 'Show as a table' },
  time: { es: 'Tiempo', en: 'Time' },
  kind: { es: 'Tipo', en: 'Kind' },
  kinds: {
    fixed: { es: 'fijo', en: 'fixed' },
    estimate: { es: 'estimado', en: 'estimated' },
    mixed: { es: 'fijo + estimado', en: 'fixed + estimated' }
  },
  notCounted: {
    es: 'No cuenta la espera en INICIO ni en RETIRO, que dependen de una persona.',
    en: 'It leaves out the waits in INICIO and RETIRO, which depend on a person.'
  }
} satisfies Record<
  string,
  Localized | Localized<(turn: string, tare: string, pause: number) => string> | Record<string, Localized>
>

interface Slider {
  key: keyof TimingSettings
  name: Localized
  hint: Localized
  min: number
  max: number
  step: number
  firmwareKey?: string
}

const SETTINGS: Slider[] = [
  {
    key: 'settle',
    firmwareKey: 'settle',
    name: { es: 'Asentamiento tras la dosis', en: 'Settle after the dose' },
    hint: { es: 'DOSIF espera esto después del giro', en: 'DOSIF waits this long after the turn' },
    min: 0,
    max: 5000,
    step: 100
  },
  {
    key: 'weight',
    firmwareKey: 'weight',
    name: { es: 'Espera máxima del pesaje', en: 'Longest weighing wait' },
    hint: { es: 'PESAJE sigue a esta altura aunque no esté estable', en: 'PESAJE moves on at this point even if not stable' },
    min: 200,
    max: 5000,
    step: 100
  },
  {
    key: 'transfer',
    firmwareKey: 'transfer',
    name: { es: 'Empuje del traspaso', en: 'Transfer push' },
    hint: { es: 'Duración de TRASPASO', en: 'Length of TRASPASO' },
    min: 200,
    max: 5000,
    step: 100
  },
  {
    key: 'grind',
    firmwareKey: 'grind',
    name: { es: 'Molienda', en: 'Grind' },
    hint: { es: 'Duración de MOLIENDA; el molino se corta a los 30 s', en: 'Length of MOLIENDA; the grinder is cut off at 30 s' },
    min: 0,
    max: 60000,
    step: 500
  },
  {
    key: 'cap',
    firmwareKey: 'cap',
    name: { es: 'Empuje de la tapa', en: 'Cap push' },
    hint: { es: 'Duración de CIERRE; el solenoide se corta a los 10 s', en: 'Length of CIERRE; the solenoid is cut off at 10 s' },
    min: 0,
    max: 15000,
    step: 100
  },
  {
    key: 'elevUp',
    firmwareKey: 'elevUp',
    name: { es: 'Límite de subida', en: 'Lift limit' },
    hint: { es: 'Si el elevador no llega arriba en este tiempo: ERROR', en: 'If the elevator is not at the top by then: ERROR' },
    min: 1000,
    max: 10000,
    step: 250
  },
  {
    key: 'elevDown',
    firmwareKey: 'elevDown',
    name: { es: 'Límite de bajada', en: 'Lower limit' },
    hint: { es: 'Si el elevador no llega abajo en este tiempo: ERROR', en: 'If the elevator is not at the bottom by then: ERROR' },
    min: 1000,
    max: 10000,
    step: 250
  }
]

const GUESSES: Slider[] = [
  {
    key: 'travel',
    name: { es: 'Recorrido del elevador', en: 'Elevator travel' },
    hint: {
      es: 'Cuánto tarda en llegar al sensor. El simulador de la app usa unos 2,5 s.',
      en: 'How long it takes to reach the sensor. The app’s simulator uses about 2.5 s.'
    },
    min: 500,
    max: 10000,
    step: 100
  },
  {
    key: 'weighing',
    name: { es: 'Lectura estable', en: 'Stable reading' },
    hint: {
      es: 'Al menos 3 lecturas y 300 ms sin cambios: unos 0,6 s si nada vibra.',
      en: 'At least 3 readings and 300 ms without change: about 0.6 s if nothing shakes.'
    },
    min: 300,
    max: 5000,
    step: 100
  }
]

const settings = reactive<TimingSettings>(defaultSettings())
const resetAll = (): void => void Object.assign(settings, defaultSettings())

const batch = computed(() => layOutBatch(settings))
const perPill = computed(() => {
  const loop = batch.value.segments.filter((s) => s.row === 'stage' && s.pill !== undefined)
  const length = loop.reduce((sum, s) => sum + (s.end - s.start), 0)
  return length / Math.max(settings.pills, 1)
})

// ------------------------------------------------------------------ the chart

const root = ref<HTMLElement>()
const width = ref(720)
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    width.value = Math.max(Math.round(entry.contentRect.width), 280)
  })
  observer.observe(root.value!)
})
onBeforeUnmount(() => observer?.disconnect())

const narrow = computed(() => width.value < 560)
const labelW = computed(() => (narrow.value ? 78 : 150))
const ROW_H = 28
const TOP = 26
const ROWS: { id: Row; name: Localized }[] = [{ id: 'stage', name: ui.stage }, ...PARTS.map((p) => ({ id: p.id as Row, name: p.name }))]
const shortNames: Partial<Record<Row, Localized>> = {
  transfer: { es: 'Traspaso', en: 'Transfer' },
  cap: { es: 'Tapa', en: 'Cap' }
}
const rowName = (row: { id: Row; name: Localized }): string =>
  narrow.value && shortNames[row.id] ? t(shortNames[row.id]!) : t(row.name)

const height = computed(() => TOP + ROWS.length * ROW_H + 8)
const plotW = computed(() => width.value - labelW.value - 10)
const x = (ms: number): number => labelW.value + (ms / batch.value.total) * plotW.value
const rowY = (row: Row): number => TOP + ROWS.findIndex((r) => r.id === row) * ROW_H

const ticks = computed(() => {
  const total = batch.value.total / 1000
  const room = Math.max(Math.floor(plotW.value / 60), 2)
  const step = [1, 2, 5, 10, 15, 20, 30, 60, 120, 300].find((s) => total / s <= room) ?? 600
  const list: number[] = []
  for (let s = 0; s <= total + 1e-6; s += step) list.push(s)
  return list
})

const STAGE_SHORT: Partial<Record<StageId, string>> = { ASCENSOR: 'ASC', DOSIF: 'DOS', PESAJE: 'PES', TRASPASO: 'TRA', MOLIENDA: 'MOL', DESCARGA: 'DES', CIERRE: 'CIE' }

function segmentLabel(segment: Segment): string {
  if (segment.row !== 'stage') return ''
  const w = x(segment.end) - x(segment.start)
  if (w > segment.stage.length * 7.4 + 8) return segment.stage
  const short = STAGE_SHORT[segment.stage]
  if (short && w > short.length * 7.4 + 6) return short
  return ''
}

function segmentTitle(segment: Segment): string {
  const kind = segment.kind === 'fixed' ? t(ui.kinds.fixed) : t(ui.kinds.estimate)
  const pill = segment.pill ? ` · ${t(ui.pillWord)} ${segment.pill}` : ''
  return `${segment.stage}${pill}: ${seconds(segment.end - segment.start, locale.value, 2)} (${kind})`
}

/** The stage row merges the two halves of DOSIF only for the table */
const table = computed(() => {
  const rows = new Map<StageId, { ms: number; kinds: Set<string> }>()
  for (const segment of batch.value.segments) {
    if (segment.row !== 'stage') continue
    const row = rows.get(segment.stage) ?? { ms: 0, kinds: new Set<string>() }
    row.ms += segment.end - segment.start
    row.kinds.add(segment.kind)
    rows.set(segment.stage, row)
  }
  return BATCH_STAGES.filter((id) => rows.has(id)).map((id) => {
    const row = rows.get(id)!
    const kind = row.kinds.size > 1 ? ui.kinds.mixed : row.kinds.has('fixed') ? ui.kinds.fixed : ui.kinds.estimate
    return { id, name: t(nodeById(id).name), ms: row.ms, kind: t(kind) }
  })
})

const value = (slider: Slider): string => seconds(settings[slider.key], locale.value)
const onInput = (slider: Slider, event: Event): void => {
  settings[slider.key] = Number((event.target as HTMLInputElement).value)
}
const isDefault = (slider: Slider): boolean => settings[slider.key] === defaultSettings()[slider.key]
</script>

<template>
  <div ref="root" class="cycle-timing">
    <div class="summary">
      <div class="total">
        <span class="big">≈ {{ seconds(batch.total, locale) }}</span>
        <span class="sub">{{ t(ui.total) }}, {{ settings.pills }} {{ t(ui.pillsWord) }} · {{ seconds(perPill, locale) }} {{ t(ui.perPill) }}</span>
      </div>
      <div class="share">
        {{ seconds(batch.estimated, locale) }} {{ t(ui.estimatedPart) }}
        ({{ Math.round((batch.estimated / batch.total) * 100) }} %)
      </div>
    </div>

    <ul class="legend">
      <li><span class="swatch fixed" aria-hidden="true" />{{ t(ui.fixed) }}</li>
      <li><span class="swatch estimate" aria-hidden="true" />{{ t(ui.estimate) }}</li>
    </ul>

    <div class="chart">
      <svg :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`" role="img" :aria-label="t(ui.chart)">
        <defs>
          <pattern :id="`${uid}-hatch`" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" class="hatch-bg" />
            <line x1="0" y1="0" x2="0" y2="6" class="hatch-line" />
          </pattern>
        </defs>

        <g class="axis">
          <g v-for="tick in ticks" :key="tick">
            <line :x1="x(tick * 1000)" :x2="x(tick * 1000)" :y1="TOP - 4" :y2="height - 6" />
            <text :x="x(tick * 1000)" :y="TOP - 10" text-anchor="middle">{{ tick }} s</text>
          </g>
        </g>

        <g v-for="row in ROWS" :key="row.id">
          <line class="row-line" :x1="labelW" :x2="width - 10" :y1="rowY(row.id) + ROW_H" :y2="rowY(row.id) + ROW_H" />
          <text :class="['row-label', { strong: row.id === 'stage' }]" :x="labelW - 8" :y="rowY(row.id) + ROW_H / 2 + 4" text-anchor="end">
            {{ rowName(row) }}
          </text>
        </g>

        <g v-for="(segment, index) in batch.segments" :key="index">
          <rect
            :class="['bar', segment.kind, { stage: segment.row === 'stage' }]"
            :x="x(segment.start)"
            :y="rowY(segment.row) + 5"
            :width="Math.max(x(segment.end) - x(segment.start) - (segment.row === 'stage' ? 1 : 0), 1)"
            :height="ROW_H - 10"
            :fill="segment.kind === 'estimate' ? `url(#${uid}-hatch)` : undefined"
            rx="2"
          >
            <title>{{ segmentTitle(segment) }}</title>
          </rect>
          <text
            v-if="segmentLabel(segment)"
            class="bar-label"
            :x="(x(segment.start) + x(segment.end)) / 2"
            :y="rowY(segment.row) + ROW_H / 2 + 4"
            text-anchor="middle"
          >
            {{ segmentLabel(segment) }}
          </text>
        </g>
      </svg>
    </div>
    <p class="note">{{ t(ui.notCounted) }}</p>

    <ul v-if="batch.warnings.length" class="warnings">
      <li v-for="warning in batch.warnings" :key="warning.id">{{ t(warning.text) }}</li>
    </ul>

    <div class="controls">
      <label class="pills">
        <span class="name">{{ t(ui.pills) }}</span>
        <input v-model.number="settings.pills" type="range" min="1" max="64" step="1" />
        <output>{{ settings.pills }}</output>
      </label>

      <fieldset>
        <legend><span class="swatch fixed" aria-hidden="true" />{{ t(ui.settings) }}</legend>
        <label v-for="slider in SETTINGS" :key="slider.key">
          <span class="name">
            {{ t(slider.name) }} <code>{{ slider.firmwareKey }}</code>
          </span>
          <input
            type="range"
            :min="slider.min"
            :max="slider.max"
            :step="slider.step"
            :value="settings[slider.key]"
            @input="onInput(slider, $event)"
          />
          <output :class="{ changed: !isDefault(slider) }">{{ value(slider) }}</output>
          <span class="hint">{{ t(slider.hint) }}</span>
        </label>
      </fieldset>

      <fieldset>
        <legend><span class="swatch estimate" aria-hidden="true" />{{ t(ui.estimates) }}</legend>
        <label v-for="slider in GUESSES" :key="slider.key">
          <span class="name">{{ t(slider.name) }}</span>
          <input
            type="range"
            :min="slider.min"
            :max="slider.max"
            :step="slider.step"
            :value="settings[slider.key]"
            @input="onInput(slider, $event)"
          />
          <output :class="{ changed: !isDefault(slider) }">{{ value(slider) }}</output>
          <span class="hint">{{ t(slider.hint) }}</span>
        </label>
        <p class="hint fixed-note">
          {{
            t(ui.alsoEstimated)(
              seconds(DOSE_TURN_MS, locale),
              seconds(ESTIMATES.tare, locale),
              ESTIMATES.tarePause
            )
          }}
        </p>
      </fieldset>

      <button type="button" class="reset" @click="resetAll">{{ t(ui.reset) }}</button>
    </div>

    <details class="table">
      <summary>{{ t(ui.table) }}</summary>
      <table>
        <thead>
          <tr>
            <th>{{ t(ui.stage) }}</th>
            <th>{{ t(ui.time) }}</th>
            <th>{{ t(ui.kind) }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in table" :key="row.id">
            <td><code>{{ row.id }}</code> {{ row.name }}</td>
            <td>{{ seconds(row.ms, locale, 2) }}</td>
            <td>{{ row.kind }}</td>
          </tr>
          <tr>
            <td>
              <strong>{{ t(ui.total) }}</strong>
            </td>
            <td>
              <strong>{{ seconds(batch.total, locale, 2) }}</strong>
            </td>
            <td />
          </tr>
        </tbody>
      </table>
    </details>
  </div>
</template>

<style scoped>
.cycle-timing {
  margin: 24px 0;
}

.summary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 16px;
}

.total {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
}

.big {
  font-size: 28px;
  font-weight: 700;
  color: var(--vp-c-brand-1);
  font-variant-numeric: tabular-nums;
}

.sub,
.share {
  font-size: 14px;
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin: 8px 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.legend li {
  margin: 0;
}

.swatch {
  display: inline-block;
  width: 18px;
  height: 11px;
  margin-right: 6px;
  vertical-align: -1px;
  border-radius: 2px;
  border: 1.25px solid var(--vp-c-brand-1);
}

.swatch.fixed {
  background: var(--vp-c-brand-1);
}

.swatch.estimate {
  background: repeating-linear-gradient(
    45deg,
    var(--vp-c-brand-soft) 0 2px,
    var(--vp-c-brand-1) 2px 3.5px,
    var(--vp-c-brand-soft) 3.5px 5px
  );
}

.chart {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  overflow: hidden;
}

svg {
  display: block;
  font-family: var(--vp-font-family-base);
}

.axis line {
  stroke: var(--vp-c-divider);
  stroke-width: 1;
}

.axis text {
  font-size: 11px;
  fill: var(--vp-c-text-3);
  font-variant-numeric: tabular-nums;
}

.row-line {
  stroke: var(--vp-c-divider);
  stroke-width: 1;
  opacity: 0.6;
}

.row-label {
  font-size: 12px;
  fill: var(--vp-c-text-2);
}

.row-label.strong {
  font-weight: 600;
  fill: var(--vp-c-text-1);
}

.bar {
  stroke: var(--vp-c-brand-1);
  stroke-width: 1.25;
}

.bar.fixed {
  fill: var(--vp-c-brand-1);
}

.bar.stage.fixed {
  fill: var(--vp-c-brand-soft);
}

.bar-label {
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  font-weight: 600;
  fill: var(--vp-c-text-1);
  pointer-events: none;
}

.hatch-bg {
  fill: var(--vp-c-bg);
}

.hatch-line {
  stroke: var(--vp-c-brand-1);
  stroke-width: 1.5;
  opacity: 0.55;
}

.note {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--vp-c-text-3);
}

.warnings {
  margin: 10px 0 0;
  padding: 8px 12px 8px 28px;
  border-radius: 8px;
  border: 1px solid var(--vp-c-warning-1);
  background: var(--vp-c-warning-soft);
  font-size: 14px;
}

.controls {
  display: grid;
  gap: 12px;
  margin-top: 16px;
}

fieldset {
  margin: 0;
  padding: 10px 14px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 12px 20px;
}

legend {
  padding: 0 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

label {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 2px 10px;
  font-size: 14px;
}

label .name {
  grid-column: 1 / -1;
  font-weight: 500;
}

label .name code {
  font-size: 11px;
}

input[type='range'] {
  width: 100%;
  accent-color: var(--vp-c-brand-1);
}

output {
  min-width: 52px;
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--vp-c-text-2);
}

output.changed {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.hint {
  grid-column: 1 / -1;
  font-size: 12px;
  color: var(--vp-c-text-3);
  line-height: 1.4;
}

.fixed-note {
  margin: 0;
}

.pills {
  max-width: 420px;
}

.reset {
  justify-self: start;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 4px 12px;
  font-size: 14px;
  background: var(--vp-c-bg);
  cursor: pointer;
}

.reset:hover {
  border-color: var(--vp-c-brand-1);
}

.table {
  margin-top: 12px;
}

.table summary {
  cursor: pointer;
  color: var(--vp-c-brand-1);
  font-size: 14px;
}

.table table {
  margin: 8px 0 0;
}
</style>
