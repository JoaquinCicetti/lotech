<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { NODES, PARTS, nodeById, seconds, type NodeId } from './cycle'
import { useLocale, useLocalize, type Localized } from '../../i18n'

const locale = useLocale()
const uid = useId()
const t = useLocalize()

const ui = {
  label: { es: 'Diagrama de estados del ciclo', en: 'State diagram of the cycle' },
  hint: {
    es: 'Elegir una etapa, o moverse con las flechas del teclado.',
    en: 'Pick a stage, or move with the arrow keys.'
  },
  perPill: { es: 'una vez por pastilla', en: 'once per pill' },
  fromAny: { es: 'Desde cualquier etapa en marcha', en: 'From any running stage' },
  elevatorWrong: { es: 'elevador tarde o fuera de lugar', en: 'elevator late or out of place' },
  moves: { es: 'Qué se mueve', en: 'What moves' },
  ends: { es: 'Termina cuando', en: 'Ends when' },
  timings: { es: 'Tiempos (valores por defecto)', en: 'Timings (defaults)' },
  wrong: { es: 'Qué puede fallar', en: 'What can go wrong' },
  messages: { es: 'Mensajes por serie', en: 'Serial messages' },
  parts: { es: 'Partes en esta etapa', en: 'Parts in this stage' },
  ending: {
    fixed: { es: 'Termina por tiempo', en: 'Ends on a timer' },
    sensor: { es: 'Termina por un sensor', en: 'Ends on a sensor' },
    user: { es: 'Espera a una persona', en: 'Waits for a person' },
    none: { es: 'Inmediato', en: 'Immediate' }
  },
  level: {
    on: { es: 'encendido', en: 'on' },
    idle: { es: 'quieto', en: 'stopped' },
    off: { es: 'apagado', en: 'off' }
  }
} satisfies Record<string, Localized | Record<string, Localized>>

// ------------------------------------------------------------------ layouts

interface Box {
  x: number
  y: number
}
interface Edge {
  from: NodeId
  to: NodeId
  d: string
  kind: 'main' | 'error' | 'reset'
  label?: Localized
  lx?: number
  ly?: number
  anchor?: 'start' | 'middle' | 'end'
}
interface Layout {
  width: number
  height: number
  box: { w: number; h: number; sideW: number }
  nodes: Record<NodeId, Box>
  loop: { x: number; y: number; w: number; h: number; lx: number; ly: number }
  lane: { y: number; lx: number; ly: number }
  errorNote: { x: number; y: number }
  edges: Edge[]
}

const L = {
  start: { es: 'START', en: 'START' },
  top: { es: 'arriba', en: 'at top' },
  settled: { es: 'asentada', en: 'settled' },
  weighed: { es: 'pesada', en: 'weighed' },
  more: { es: 'quedan', en: 'more' },
  full: { es: 'lote completo', en: 'batch full' },
  ground: { es: 'molido', en: 'ground' },
  bottom: { es: 'abajo', en: 'at bottom' },
  capped: { es: 'tapado', en: 'capped' },
  reset: { es: 'reset', en: 'reset' }
}

const wide: Layout = {
  width: 800,
  height: 440,
  box: { w: 120, h: 44, sideW: 132 },
  nodes: {
    INICIO: { x: 90, y: 60 },
    ASCENSOR: { x: 255, y: 60 },
    DOSIF: { x: 445, y: 60 },
    PESAJE: { x: 655, y: 60 },
    TRASPASO: { x: 550, y: 168 },
    MOLIENDA: { x: 655, y: 300 },
    DESCARGA: { x: 445, y: 300 },
    CIERRE: { x: 255, y: 300 },
    RETIRO: { x: 90, y: 300 },
    ERROR: { x: 255, y: 180 },
    PAUSE: { x: 380, y: 398 },
    EMERGENCY: { x: 540, y: 398 },
    RESET: { x: 700, y: 398 }
  },
  loop: { x: 372, y: 22, w: 356, h: 182, lx: 718, ly: 196 },
  lane: { y: 352, lx: 24, ly: 402 },
  errorNote: { x: 255, y: 222 },
  edges: [
    { from: 'INICIO', to: 'ASCENSOR', d: 'M150,60 H195', kind: 'main', label: L.start, lx: 172, ly: 50 },
    { from: 'ASCENSOR', to: 'DOSIF', d: 'M315,60 H385', kind: 'main', label: L.top, lx: 350, ly: 50 },
    { from: 'DOSIF', to: 'PESAJE', d: 'M505,60 H595', kind: 'main', label: L.settled, lx: 550, ly: 50 },
    { from: 'PESAJE', to: 'TRASPASO', d: 'M640,82 L585,146', kind: 'main', label: L.weighed, lx: 622, ly: 128, anchor: 'start' },
    { from: 'TRASPASO', to: 'DOSIF', d: 'M515,146 L460,82', kind: 'main', label: L.more, lx: 478, ly: 128, anchor: 'end' },
    { from: 'TRASPASO', to: 'MOLIENDA', d: 'M560,190 C566,246 640,236 650,278', kind: 'main', label: L.full, lx: 616, ly: 232, anchor: 'start' },
    { from: 'MOLIENDA', to: 'DESCARGA', d: 'M595,300 H505', kind: 'main', label: L.ground, lx: 550, ly: 290 },
    { from: 'DESCARGA', to: 'CIERRE', d: 'M385,300 H315', kind: 'main', label: L.bottom, lx: 350, ly: 290 },
    { from: 'CIERRE', to: 'RETIRO', d: 'M195,300 H150', kind: 'main', label: L.capped, lx: 172, ly: 290 },
    { from: 'RETIRO', to: 'INICIO', d: 'M60,278 V82', kind: 'reset', label: L.reset, lx: 54, ly: 184, anchor: 'end' },
    { from: 'ASCENSOR', to: 'ERROR', d: 'M255,82 V158', kind: 'error' },
    { from: 'TRASPASO', to: 'ERROR', d: 'M490,172 L315,178', kind: 'error' },
    { from: 'MOLIENDA', to: 'ERROR', d: 'M600,282 C540,236 380,196 315,186', kind: 'error' },
    { from: 'DESCARGA', to: 'ERROR', d: 'M425,278 C412,236 350,200 315,192', kind: 'error' },
    { from: 'ERROR', to: 'INICIO', d: 'M195,180 C140,180 118,150 118,82', kind: 'reset', label: L.reset, lx: 126, ly: 150, anchor: 'start' }
  ]
}

const tall: Layout = {
  width: 360,
  height: 810,
  box: { w: 120, h: 44, sideW: 108 },
  nodes: {
    INICIO: { x: 120, y: 40 },
    ASCENSOR: { x: 120, y: 125 },
    DOSIF: { x: 120, y: 215 },
    PESAJE: { x: 272, y: 270 },
    TRASPASO: { x: 120, y: 325 },
    MOLIENDA: { x: 120, y: 425 },
    DESCARGA: { x: 120, y: 510 },
    CIERRE: { x: 120, y: 595 },
    RETIRO: { x: 120, y: 680 },
    ERROR: { x: 272, y: 468 },
    PAUSE: { x: 62, y: 782 },
    EMERGENCY: { x: 180, y: 782 },
    RESET: { x: 298, y: 782 }
  },
  loop: { x: 44, y: 184, w: 292, h: 174, lx: 330, ly: 202 },
  lane: { y: 728, lx: 8, ly: 748 },
  errorNote: { x: 272, y: 508 },
  edges: [
    { from: 'INICIO', to: 'ASCENSOR', d: 'M120,62 V103', kind: 'main', label: L.start, lx: 128, ly: 87, anchor: 'start' },
    { from: 'ASCENSOR', to: 'DOSIF', d: 'M120,147 V193', kind: 'main', label: L.top, lx: 128, ly: 174, anchor: 'start' },
    { from: 'DOSIF', to: 'PESAJE', d: 'M180,224 L230,248', kind: 'main', label: L.settled, lx: 212, ly: 226, anchor: 'start' },
    { from: 'PESAJE', to: 'TRASPASO', d: 'M230,292 L180,316', kind: 'main', label: L.weighed, lx: 212, ly: 318, anchor: 'start' },
    { from: 'TRASPASO', to: 'DOSIF', d: 'M110,303 V237', kind: 'main', label: L.more, lx: 102, ly: 274, anchor: 'end' },
    { from: 'TRASPASO', to: 'MOLIENDA', d: 'M120,347 V403', kind: 'main', label: L.full, lx: 128, ly: 382, anchor: 'start' },
    { from: 'MOLIENDA', to: 'DESCARGA', d: 'M120,447 V488', kind: 'main', label: L.ground, lx: 128, ly: 472, anchor: 'start' },
    { from: 'DESCARGA', to: 'CIERRE', d: 'M120,532 V573', kind: 'main', label: L.bottom, lx: 128, ly: 557, anchor: 'start' },
    { from: 'CIERRE', to: 'RETIRO', d: 'M120,617 V658', kind: 'main', label: L.capped, lx: 128, ly: 642, anchor: 'start' },
    { from: 'RETIRO', to: 'INICIO', d: 'M60,680 H22 V40 H60', kind: 'reset', label: L.reset, lx: 28, ly: 606, anchor: 'start' },
    { from: 'ASCENSOR', to: 'ERROR', d: 'M180,125 H346 V468 H326', kind: 'error' },
    { from: 'TRASPASO', to: 'ERROR', d: 'M180,336 C232,356 262,392 268,446', kind: 'error' },
    { from: 'MOLIENDA', to: 'ERROR', d: 'M180,432 L218,456', kind: 'error' },
    { from: 'DESCARGA', to: 'ERROR', d: 'M180,503 L218,480', kind: 'error' },
    { from: 'ERROR', to: 'INICIO', d: 'M296,446 V384 H354 V32 H180', kind: 'reset', label: L.reset, lx: 350, ly: 24, anchor: 'end' }
  ]
}

// ------------------------------------------------------------------ selection

/** The order the arrow keys follow: the batch, then the side paths */
const ORDER: NodeId[] = NODES.map((node) => node.id)
const selected = ref<NodeId>('DOSIF')
const node = computed(() => nodeById(selected.value))
const root = ref<HTMLElement>()

const isLinked = (edge: Edge): boolean => edge.from === selected.value || edge.to === selected.value

function choose(id: NodeId, focus = false): void {
  selected.value = id
  if (!focus) return
  // Both layouts are in the page, and only one is shown, so focus the one that is visible
  const targets = root.value?.querySelectorAll<SVGGElement>(`[data-node="${id}"]`) ?? []
  for (const target of targets) {
    if (target.getClientRects().length > 0) target.focus()
  }
}

function onKey(event: KeyboardEvent, id: NodeId): void {
  const index = ORDER.indexOf(id)
  let next: number | undefined
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % ORDER.length
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + ORDER.length) % ORDER.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = ORDER.length - 1
  else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    return choose(id)
  }
  if (next === undefined) return
  event.preventDefault()
  choose(ORDER[next], true)
}

const layouts = [
  { name: 'wide', layout: wide },
  { name: 'tall', layout: tall }
]

const edgeLabel = (edge: Edge): string => (edge.label ? t(edge.label) : '')
const timingLine = (key: string, ms: number, role: Localized): string => `${t(role)}: ${seconds(ms, locale.value)} (${key})`
</script>

<template>
  <div ref="root" class="cycle-explorer">
    <p class="hint">{{ t(ui.hint) }}</p>

    <div class="diagram">
      <svg
        v-for="{ name, layout } in layouts"
        :key="name"
        :class="['graph', name]"
        :viewBox="`0 0 ${layout.width} ${layout.height}`"
        role="group"
        :aria-label="t(ui.label)"
      >
        <defs>
          <marker
            v-for="tone in ['main', 'active', 'error']"
            :id="`${uid}-${name}-${tone}`"
            :key="tone"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0,1 L9,5 L0,9 z" :class="`head ${tone}`" />
          </marker>
        </defs>

        <!-- The per-pill loop -->
        <rect
          class="loop"
          :x="layout.loop.x"
          :y="layout.loop.y"
          :width="layout.loop.w"
          :height="layout.loop.h"
          rx="14"
        />
        <text class="loop-label" :x="layout.loop.lx" :y="layout.loop.ly" text-anchor="end">↻ {{ t(ui.perPill) }}</text>

        <!-- Side paths -->
        <line class="lane" x1="8" :x2="layout.width - 8" :y1="layout.lane.y" :y2="layout.lane.y" />
        <text
          class="lane-label"
          :x="layout.lane.lx"
          :y="layout.lane.ly"
        >
          {{ t(ui.fromAny) }}
        </text>

        <g class="edges">
          <path
            v-for="edge in layout.edges"
            :key="`${edge.from}-${edge.to}`"
            :d="edge.d"
            :class="['edge', edge.kind, { active: isLinked(edge) }]"
            :marker-end="`url(#${uid}-${name}-${isLinked(edge) ? 'active' : edge.kind === 'error' ? 'error' : 'main'})`"
          />
          <text
            v-for="edge in layout.edges.filter((e) => e.label)"
            :key="`label-${edge.from}-${edge.to}`"
            :class="['edge-label', { active: isLinked(edge) }]"
            :x="edge.lx"
            :y="edge.ly"
            :text-anchor="edge.anchor ?? 'middle'"
          >
            {{ edgeLabel(edge) }}
          </text>
          <text class="error-note" :x="layout.errorNote.x" :y="layout.errorNote.y" text-anchor="middle">
            {{ t(ui.elevatorWrong) }}
          </text>
        </g>

        <g
          v-for="item in NODES"
          :key="item.id"
          :data-node="item.id"
          :class="['node', { selected: selected === item.id, side: item.side, error: item.id === 'ERROR' }]"
          :transform="`translate(${layout.nodes[item.id].x}, ${layout.nodes[item.id].y})`"
          role="button"
          :tabindex="selected === item.id ? 0 : -1"
          :aria-pressed="selected === item.id"
          :aria-label="`${item.code}, ${t(item.name)}`"
          @click="choose(item.id, true)"
          @keydown="onKey($event, item.id)"
        >
          <rect
            :x="-(item.side && item.id !== 'ERROR' ? layout.box.sideW : layout.box.w) / 2"
            :y="-layout.box.h / 2"
            :width="item.side && item.id !== 'ERROR' ? layout.box.sideW : layout.box.w"
            :height="layout.box.h"
            rx="9"
          />
          <text :class="item.side && item.id !== 'ERROR' ? 'title' : 'code'" y="-3" text-anchor="middle">
            {{ item.side && item.id !== 'ERROR' ? t(item.name) : item.code }}
          </text>
          <text class="name" y="13" text-anchor="middle">
            {{ item.side && item.id !== 'ERROR' ? item.code : t(item.name) }}
          </text>
        </g>
      </svg>
    </div>

    <section class="detail" aria-live="polite">
      <header>
        <code class="badge">{{ node.code }}</code>
        <h3>{{ t(node.name) }}</h3>
        <span :class="['ending', node.ending]">{{ t(ui.ending[node.ending]) }}</span>
      </header>
      <p class="summary">{{ t(node.summary) }}</p>

      <div class="parts" role="list" :aria-label="t(ui.parts)">
        <div
          v-for="part in PARTS"
          :key="part.id"
          role="listitem"
          :class="['part', node.parts[part.id].level]"
          :title="t(node.parts[part.id].note)"
        >
          <span class="dot" aria-hidden="true" />
          <span class="part-name">{{ t(part.name) }}</span>
          <span class="part-note">{{ t(node.parts[part.id].note) }}</span>
          <span class="sr-only">({{ t(ui.level[node.parts[part.id].level]) }})</span>
        </div>
      </div>

      <dl>
        <div>
          <dt>{{ t(ui.moves) }}</dt>
          <dd>{{ t(node.moves) }}</dd>
        </div>
        <div>
          <dt>{{ t(ui.ends) }}</dt>
          <dd>{{ t(node.endsWhen) }}</dd>
        </div>
        <div v-if="node.timings.length">
          <dt>{{ t(ui.timings) }}</dt>
          <dd>
            <ul>
              <li v-for="timing in node.timings" :key="timing.key">
                {{ timingLine(timing.key, timing.ms, timing.role) }}
              </li>
            </ul>
          </dd>
        </div>
        <div>
          <dt>{{ t(ui.wrong) }}</dt>
          <dd>
            <ul class="problems">
              <li v-for="(problem, index) in node.problems" :key="index">
                <strong>{{ t(problem.what) }}.</strong> {{ t(problem.response) }}
              </li>
            </ul>
          </dd>
        </div>
        <div>
          <dt>{{ t(ui.messages) }}</dt>
          <dd class="messages">
            <code v-for="message in node.messages" :key="message">{{ message }}</code>
          </dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.cycle-explorer {
  container-type: inline-size;
  margin: 24px 0;
}

.hint {
  margin: 0 0 8px;
  font-size: 14px;
  color: var(--vp-c-text-2);
}

.diagram {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  padding: 8px;
}

.graph {
  display: block;
  width: 100%;
  height: auto;
  font-family: var(--vp-font-family-base);
  overflow: visible;
}

.graph.tall {
  display: none;
}

@container (max-width: 560px) {
  .graph.wide {
    display: none;
  }
  .graph.tall {
    display: block;
  }
}

.loop {
  fill: var(--vp-c-brand-soft);
  stroke: var(--vp-c-brand-1);
  stroke-width: 1.25;
  stroke-dasharray: 5 4;
  opacity: 0.75;
}

.loop-label {
  font-size: 12px;
  font-weight: 600;
  fill: var(--vp-c-brand-1);
}

.lane {
  stroke: var(--vp-c-divider);
  stroke-width: 1.25;
  stroke-dasharray: 4 4;
}

.lane-label {
  font-size: 12px;
  fill: var(--vp-c-text-2);
}

.edge {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
}

.edge.reset {
  stroke-dasharray: 2 3;
}

.edge.error {
  stroke: var(--vp-c-danger-1);
  stroke-dasharray: 5 4;
  opacity: 0.7;
}

.edge.active {
  stroke: var(--vp-c-brand-1);
  stroke-width: 2;
  opacity: 1;
}

.edge.error.active {
  stroke: var(--vp-c-danger-1);
}

.head.main {
  fill: var(--vp-c-text-3);
}
.head.active {
  fill: var(--vp-c-brand-1);
}
.head.error {
  fill: var(--vp-c-danger-1);
}

.edge-label {
  font-size: 11px;
  fill: var(--vp-c-text-2);
}

.edge-label.active {
  fill: var(--vp-c-brand-1);
  font-weight: 600;
}

.error-note {
  font-size: 11px;
  fill: var(--vp-c-danger-1);
}

.node {
  cursor: pointer;
  outline: none;
}

.node rect {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
  transition:
    fill 0.15s,
    stroke 0.15s;
}

.node.side rect {
  stroke-dasharray: 4 3;
}

.node.error rect {
  stroke: var(--vp-c-danger-1);
}

.node .code {
  font-family: var(--vp-font-family-mono);
  font-size: 12.5px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}

.node .title {
  font-size: 12.5px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}

.node .name {
  font-size: 11px;
  fill: var(--vp-c-text-2);
}

.node:hover rect {
  stroke: var(--vp-c-brand-1);
}

.node.selected rect {
  fill: var(--vp-c-brand-1);
  stroke: var(--vp-c-brand-1);
}

.node.error.selected rect {
  fill: var(--vp-c-danger-1);
  stroke: var(--vp-c-danger-1);
}

.node.selected .code,
.node.selected .title,
.node.selected .name {
  fill: var(--vp-c-white);
}

.dark .node.selected .code,
.dark .node.selected .title,
.dark .node.selected .name {
  fill: var(--vp-c-black);
}

.node:focus-visible rect {
  stroke: var(--vp-c-brand-2);
  stroke-width: 3;
}

@media (prefers-reduced-motion: reduce) {
  .node rect {
    transition: none;
  }
}

/* ---------------------------------------------------------------- detail */

.detail {
  margin-top: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 16px 20px;
}

.detail header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.detail h3 {
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 18px;
  line-height: 1.4;
}

.badge {
  font-weight: 700;
  color: var(--vp-c-brand-1);
}

.ending {
  margin-left: auto;
  font-size: 12px;
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-2);
}

.ending.fixed {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.summary {
  margin: 8px 0 12px;
}

.parts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 6px;
  margin-bottom: 12px;
}

.part {
  display: grid;
  grid-template-columns: 12px 1fr;
  column-gap: 8px;
  align-items: center;
  padding: 6px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.35;
}

.part .dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1.5px solid var(--vp-c-text-3);
  grid-row: span 2;
}

.part.on {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.part.on .dot {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.part.idle .dot {
  border-color: var(--vp-c-brand-1);
}

.part.off {
  color: var(--vp-c-text-3);
}

.part-name {
  font-weight: 600;
}

.part-note {
  font-size: 12px;
  color: var(--vp-c-text-2);
}

.part.off .part-note {
  color: var(--vp-c-text-3);
}

dl {
  margin: 0;
  display: grid;
  gap: 10px;
}

dt {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--vp-c-text-2);
}

dd {
  margin: 2px 0 0;
}

dd ul {
  margin: 0;
  padding-left: 18px;
}

dd li + li {
  margin-top: 4px;
}

.messages {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.messages code {
  font-size: 12px;
  word-break: break-all;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
