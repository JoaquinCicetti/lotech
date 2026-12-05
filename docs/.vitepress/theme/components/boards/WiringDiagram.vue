<script setup lang="ts">
// The machine's wiring: the Arduino Mega in the middle and every part around it. Hover or tap
// a wire, a pin or a part to highlight the connection and read what it does. With `focus`, it
// shows only some parts, zoomed in, for the sections of the wiring page.
import { useData } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import './boards.css'
import PartShape, { type Caption } from './PartShape.vue'
import {
  flagList,
  inline,
  labelPoint,
  mainsZone,
  megaPinList,
  MM,
  overviewBox,
  pathD,
  pinPos,
  pinSide,
  placement,
  routeOf,
  shapes,
  stubList,
  wiredConns,
  type Flag,
  type Pt
} from './geometry'
import {
  connById,
  conns,
  connsOf,
  megaPinLabel,
  partById,
  parts,
  pinLabel,
  sourceLabel,
  subsystemOrder,
  subsystems,
  tr,
  type Conn,
  type Lang,
  type Subsystem
} from './wiring'

const props = defineProps<{
  lang?: Lang
  /** Part ids to show alone, zoomed in */
  focus?: string[]
  /** Accessible title of the drawing */
  title?: string
}>()

const { lang: siteLang } = useData()
const L = computed<Lang>(() => props.lang ?? (siteLang.value.startsWith('en') ? 'en' : 'es'))
const t = (es: string, en: string) => (L.value === 'en' ? en : es)
const uid = useId()

// ------------------------------------------------------------------ what is shown --

const focusSet = computed(() => (props.focus?.length ? new Set(props.focus) : null))
const shownParts = computed(() =>
  parts.filter((p) => placement[p.id] && (!focusSet.value || focusSet.value.has(p.id) || p.id === 'mega'))
)
const shownIds = computed(() => new Set(shownParts.value.map((p) => p.id)))
const touchesFocus = (c: Conn) =>
  !focusSet.value || focusSet.value.has(c.from.part) || focusSet.value.has(c.to.part)

const wires = computed(() =>
  wiredConns
    .filter((c) => shownIds.value.has(c.from.part) && shownIds.value.has(c.to.part) && touchesFocus(c))
    .map((c) => ({ c, pts: routeOf(c) as Pt[] }))
)
const flags = computed(() => flagList.filter((f) => shownIds.value.has(f.part) && touchesFocus(f.conn)))
const stubs = computed(() => stubList.filter((c) => touchesFocus(c)))
const inlines = computed(() => inline.filter((i) => wires.value.some((w) => w.c.id === i.conn)))
const showMains = computed(() => shownParts.value.some((p) => p.mains))

// --------------------------------------------------------------------- filters --

const enabled = ref<Set<Subsystem>>(new Set(subsystemOrder))
function toggle(s: Subsystem) {
  const next = new Set(enabled.value)
  if (next.has(s) && next.size === 1) subsystemOrder.forEach((x) => next.add(x))
  else if (next.size === subsystemOrder.length) {
    next.clear()
    next.add(s)
  } else if (next.has(s)) next.delete(s)
  else next.add(s)
  enabled.value = next
}
const filtered = (c: Conn) => !enabled.value.has(c.subsystem)
const partFiltered = (id: string) => {
  if (id === 'mega') return false
  const cs = connsOf(id)
  return cs.length > 0 && cs.every(filtered) && !enabled.value.has(partById[id].subsystem)
}

// ------------------------------------------------------------------- selection --

type Sel = { kind: 'conn' | 'part'; id: string }
const hover = ref<Sel | null>(null)
const pinned = ref<Sel | null>(null)
const active = computed(() => hover.value ?? pinned.value)

const activeConns = computed<Set<string>>(() => {
  const a = active.value
  if (!a) return new Set()
  if (a.kind === 'conn') return new Set([a.id])
  // The Arduino touches everything: hovering it would light the whole drawing
  if (a.id === 'mega') return new Set()
  return new Set(connsOf(a.id).map((c) => c.id))
})
const activeParts = computed<Set<string>>(() => {
  const set = new Set<string>()
  const a = active.value
  if (a?.kind === 'part') set.add(a.id)
  for (const id of activeConns.value) {
    const c = connById[id]
    set.add(c.from.part)
    set.add(c.to.part)
  }
  return set
})

function enter(sel: Sel) {
  hover.value = sel
}
function leave() {
  hover.value = null
}
function pick(sel: Sel) {
  pinned.value = pinned.value?.kind === sel.kind && pinned.value.id === sel.id ? null : sel
}
function connAtPin(part: string, pin: string): Conn | undefined {
  return conns.find(
    (c) =>
      ((c.from.part === part && c.from.pin === pin) || (c.to.part === part && c.to.pin === pin)) &&
      (shownIds.value.has(c.from.part === part ? c.to.part : c.from.part) || c.reserved || flagList.some((f) => f.conn === c))
  )
}
function pinHover(part: string, pin: string | null) {
  if (!pin) return leave()
  const c = connAtPin(part, pin)
  if (c) enter({ kind: 'conn', id: c.id })
}
function pinPick(part: string, pin: string) {
  const c = connAtPin(part, pin)
  if (c) pick({ kind: 'conn', id: c.id })
}

const quiet = computed(() => !active.value || (active.value.kind === 'part' && active.value.id === 'mega'))
const connState = (c: Conn) => {
  if (filtered(c)) return 'is-filtered'
  if (quiet.value) return ''
  return activeConns.value.has(c.id) ? 'is-active' : 'is-dim'
}
const partState = (id: string): 'idle' | 'active' | 'dim' => {
  if (partFiltered(id)) return 'dim'
  if (quiet.value) return 'idle'
  if (id === 'mega') return 'idle'
  return activeParts.value.has(id) ? 'active' : 'dim'
}

/** Which pins of each part are connected (and to what subsystem), and which are lit */
const pinInfo = computed(() => {
  const subs: Record<string, Record<string, Subsystem>> = {}
  const lit: Record<string, string[]> = {}
  const reserved: string[] = []
  const add = (part: string, pin: string, c: Conn) => {
    ;(subs[part] ??= {})[pin] = c.subsystem
    if (activeConns.value.has(c.id)) (lit[part] ??= []).push(pin)
  }
  for (const { c } of wires.value) {
    add(c.from.part, c.from.pin, c)
    add(c.to.part, c.to.pin, c)
  }
  for (const f of flags.value) add(f.part, f.pin, f.conn)
  for (const c of stubs.value) {
    add('mega', c.from.pin, c)
    reserved.push(c.from.pin)
  }
  return { subs, lit, reserved }
})

// ------------------------------------------------------------------- captions --

const captions: Record<string, { at: Caption; lines?: (l: Lang) => string[] }> = {
  mega: { at: 'none' },
  drvDose: { at: 'none' },
  drvElev: { at: 'none' },
  mosCap: { at: 'none' },
  mosTransfer: { at: 'none' },
  motDose: {
    at: 'above',
    lines: (l) => [l === 'en' ? 'Dosing wheel' : 'Rueda dosificadora', 'NEMA 17 + TMC2208', l === 'en' ? '(to confirm)' : '(por confirmar)']
  },
  motElev: {
    at: 'above',
    lines: (l) => [l === 'en' ? 'Elevator' : 'Elevador', 'NEMA 17 + TMC2208', l === 'en' ? '(to confirm)' : '(por confirmar)']
  },
  solCap: {
    at: 'above',
    lines: (l) => [l === 'en' ? 'Cap' : 'Tapa', l === 'en' ? 'solenoid' : 'solenoide']
  },
  solTransfer: {
    at: 'above',
    lines: (l) => [l === 'en' ? 'Transfer' : 'Transferencia', l === 'en' ? 'solenoid' : 'solenoide']
  },
  grinder: { at: 'above' },
  relay: { at: { x: 60, y: 122, anchor: 'middle' } },
  mains: { at: 'inside', lines: (l) => (l === 'en' ? ['Mains', 'voltage: ?'] : ['Red eléctrica', 'tensión: ?']) },
  hx711: { at: 'right' },
  loadcell: { at: 'right' },
  vl53: { at: 'above' },
  btnStop: { at: 'above', lines: (l) => [l === 'en' ? 'Emergency' : 'Emergencia'] },
  btnStart: { at: 'above', lines: (l) => [l === 'en' ? 'Start' : 'Inicio'] },
  sensJar: { at: 'inside', lines: (l) => [l === 'en' ? 'Jar (reserved)' : 'Frasco (reservado)'] },
  sensPills: { at: 'inside', lines: (l) => [l === 'en' ? 'Pills (reserved)' : 'Pastillas (reservado)'] },
  leds: { at: { x: 60, y: 62, anchor: 'middle' }, lines: (l) => [l === 'en' ? 'LED strip · WS2812B' : 'Tira de LED · WS2812B'] },
  oled: { at: 'below' },
  pc: { at: 'below' },
  psu12: { at: { x: 120, y: 112, anchor: 'start' } },
  buck: { at: 'above' }
}

// ---------------------------------------------------------------- flags & stubs --

function flagGeo(f: Flag) {
  const p = pinPos(f.part, f.pin) as Pt
  const side = pinSide(f.part, f.pin)
  const dir = { t: [0, -1], b: [0, 1], l: [-1, 0], r: [1, 0] }[side]
  const len = 9
  const end = { x: p.x + dir[0] * len, y: p.y + dir[1] * len }
  return { p, end, dir, side }
}
const flagText = (f: Flag) => (f.kind === '12v' ? '12V' : f.kind === '5v' ? '5V' : 'GND')

function stubGeo(c: Conn) {
  const p = pinPos('mega', c.from.pin) as Pt
  return { p, end: { x: p.x, y: p.y - 18 } }
}

// The outer column of the Arduino's double header has its numbers on the side the wires
// leave from, so the numbers of the pins in use are drawn again on top of the wires.
const outerLabels = computed(() => {
  const used = pinInfo.value.subs.mega ?? {}
  const at = placement.mega
  return megaPinList
    .filter((p) => p.header === 'right' && p.x > 95 * MM && used[p.id])
    .map((p) => ({ id: p.id, label: p.label, x: at.x + p.x + 9, y: at.y + p.y, lit: (pinInfo.value.lit.mega ?? []).includes(p.id) }))
})

// ----------------------------------------------------------------- the view box --

const viewBox = computed(() => {
  if (!focusSet.value) return overviewBox
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  const grow = (x: number, y: number, m = 0) => {
    x0 = Math.min(x0, x - m)
    y0 = Math.min(y0, y - m)
    x1 = Math.max(x1, x + m)
    y1 = Math.max(y1, y + m)
  }
  for (const p of shownParts.value) {
    if (p.id === 'mega') continue
    const pos = placement[p.id]
    const s = shapes[p.kind]
    grow(pos.x, pos.y, 30)
    grow(pos.x + s.w, pos.y + s.h, 30)
    const at = captions[p.id]?.at ?? 'below'
    if (at === 'above') grow(pos.x + s.w / 2, pos.y - 56)
    if (at === 'below') grow(pos.x + s.w / 2, pos.y + s.h + 46)
    if (at === 'right') grow(pos.x + s.w + 170, pos.y + s.h / 2)
    if (typeof at === 'object') grow(pos.x + at.x + (at.anchor === 'start' ? 160 : 70), pos.y + at.y + 22)
  }
  for (const w of wires.value) for (const p of w.pts) grow(p.x, p.y, 20)
  for (const c of stubs.value) grow(stubGeo(c).p.x, stubGeo(c).p.y - 40, 20)
  // Show a band of the Arduino around the pins in use, so the header can be recognised
  const megaPins = [...wires.value.map((w) => w.c), ...stubs.value]
    .flatMap((c) => [c.from, c.to])
    .filter((e) => e.part === 'mega')
  for (const e of megaPins) {
    const p = pinPos('mega', e.pin) as Pt
    grow(p.x, p.y, 44)
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
})
const vb = computed(() => `${viewBox.value.x} ${viewBox.value.y} ${viewBox.value.w} ${viewBox.value.h}`)
const clipId = `${uid}-clip`

// --------------------------------------------------------------------- panel --

const panel = computed(() => {
  const a = active.value
  if (!a) return null
  if (a.kind === 'conn') {
    const c = connById[a.id]
    const ends = [c.from, c.to].map((e) => ({
      part: partById[e.part].name[L.value],
      pin: e.part === 'mega' ? megaPinLabel(e.pin) : e.pin.replace('-', '−')
    }))
    return { kind: 'conn' as const, c, ends }
  }
  const p = partById[a.id]
  return {
    kind: 'part' as const,
    p,
    list: connsOf(p.id).filter((c) => !c.reserved || p.id !== 'mega')
  }
})

const wireAria = (c: Conn) => {
  const from = `${partById[c.from.part].name[L.value]} ${pinLabel(c.from)}`
  const to = `${partById[c.to.part].name[L.value]} ${pinLabel(c.to)}`
  return `${c.signal}: ${from} → ${to}${c.source !== 'code' ? `. ${sourceLabel[c.source][L.value]}` : ''}`
}

const wireLabel = (c: Conn) => {
  const mega = c.from.part === 'mega' ? c.from : c.to.part === 'mega' ? c.to : null
  return mega ? `${megaPinLabel(mega.pin).split(' ')[0]} · ${c.signal}` : c.signal
}

function onKey(e: KeyboardEvent, sel: Sel) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    pick(sel)
  }
}

// ------------------------------------------------------------------ full screen --

const expanded = ref(false)
const root = ref<HTMLElement>()
function onEsc(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (expanded.value) expanded.value = false
    else pinned.value = null
  }
}
onMounted(() => window.addEventListener('keydown', onEsc))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onEsc)
  document.documentElement.classList.remove('lw-no-scroll')
})
watch(expanded, (v) => {
  document.documentElement.classList.toggle('lw-no-scroll', v)
  if (v) root.value?.focus()
})

const svgTitle = computed(
  () =>
    props.title ??
    (focusSet.value
      ? t('Conexiones de ', 'Connections of ') +
        [...focusSet.value].map((id) => partById[id]?.name[L.value]).join(', ')
      : t(
          'Cableado de la máquina: el Arduino Mega en el centro y cada parte conectada a sus pines',
          'Wiring of the machine: the Arduino Mega in the middle and every part connected to its pins'
        ))
)
</script>

<template>
  <div
    ref="root"
    :class="['lw-root', focus ? 'is-focus' : 'is-overview', expanded ? 'is-expanded' : '']"
    tabindex="-1"
  >
    <div class="lw-toolbar">
      <div v-if="!focus" class="lw-chips" role="group" :aria-label="t('Filtrar por sistema', 'Filter by subsystem')">
        <button
          v-for="s in subsystemOrder"
          :key="s"
          type="button"
          :class="['lw-chip', `lw-s-${s}`, enabled.has(s) ? 'is-on' : '']"
          :aria-pressed="enabled.has(s)"
          @click="toggle(s)"
        >
          <span class="lw-chip-swatch" aria-hidden="true" />
          {{ subsystems[s].label[L] }}
        </button>
      </div>
      <button v-if="!focus" type="button" class="lw-expand" @click="expanded = !expanded">
        {{ expanded ? t('Cerrar', 'Close') : t('Pantalla completa', 'Full screen') }}
      </button>
    </div>

    <p v-if="!focus && !expanded" class="lw-swipe">
      {{ t('Deslizá el dibujo para verlo entero, o abrilo en pantalla completa.', 'Swipe the drawing to see all of it, or open it full screen.') }}
    </p>
    <div class="lw-scroll">
      <svg
        :viewBox="vb"
        :class="['lw-svg', active ? 'has-active' : '']"
        role="group"
        :aria-labelledby="`${uid}-title`"
        :style="
          focus
            ? { aspectRatio: `${viewBox.w} / ${viewBox.h}`, width: `min(100%, ${Math.round((520 * viewBox.w) / viewBox.h)}px)` }
            : undefined
        "
        @click="pinned = null"
      >
        <title :id="`${uid}-title`">{{ svgTitle }}</title>
        <defs>
          <pattern :id="`${uid}-hatch`" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="10" height="10" class="lw-hatch-bg" />
            <path d="M0 0v10" class="lw-hatch-line" />
          </pattern>
          <clipPath :id="clipId">
            <rect :x="viewBox.x" :y="viewBox.y" :width="viewBox.w" :height="viewBox.h" />
          </clipPath>
        </defs>

        <!-- Mains: kept apart and marked -->
        <g v-if="showMains" class="lw-mains-zone" :clip-path="`url(#${clipId})`">
          <polygon :points="mainsZone.map((p) => p.join(',')).join(' ')" :fill="`url(#${uid}-hatch)`" class="lw-mains-poly" />
          <g :transform="`translate(${Math.max(26, viewBox.x + 16)} ${Math.max(128, viewBox.y + 22)})`">
            <path d="M0 -12 L8 2 H-8 Z" class="lw-warn-tri" />
            <text x="0" y="0" class="lw-warn-mark" text-anchor="middle">!</text>
            <text x="16" y="-2" class="lw-mains-title">{{ t('TENSIÓN DE RED', 'MAINS VOLTAGE') }}</text>
          </g>
          <text x="26" y="954" class="lw-mains-note">{{ t('Peligro: persona calificada', 'Danger: qualified person only') }}</text>
        </g>

        <!-- Parts -->
        <PartShape
          v-for="p in shownParts"
          :key="p.id"
          :part="p"
          :x="placement[p.id].x"
          :y="placement[p.id].y"
          :lang="L"
          :state="partState(p.id)"
          :pin-subs="pinInfo.subs[p.id]"
          :active-pins="pinInfo.lit[p.id]"
          :reserved-pins="p.id === 'mega' ? pinInfo.reserved : []"
          :caption="captions[p.id]?.at ?? 'below'"
          :caption-lines="captions[p.id]?.lines?.(L)"
          @enter="enter({ kind: 'part', id: p.id })"
          @leave="leave"
          @pick="pick({ kind: 'part', id: p.id })"
          @pin="(pin) => pinHover(p.id, pin)"
          @pick-pin="(pin) => pinPick(p.id, pin)"
        />

        <!-- Wires -->
        <g
          v-for="w in wires"
          :key="w.c.id"
          :class="[
            'lw-wire',
            `lw-s-${w.c.subsystem}`,
            connState(w.c),
            w.c.source !== 'code' ? 'is-unsure' : '',
            w.c.mains ? 'is-mains' : ''
          ]"
          tabindex="0"
          role="button"
          :aria-label="wireAria(w.c)"
          @mouseenter="enter({ kind: 'conn', id: w.c.id })"
          @mouseleave="leave"
          @focus="enter({ kind: 'conn', id: w.c.id })"
          @blur="leave"
          @click.stop="pick({ kind: 'conn', id: w.c.id })"
          @keydown="onKey($event, { kind: 'conn', id: w.c.id })"
        >
          <path :d="pathD(w.pts)" class="lw-wire-gap" />
          <path :d="pathD(w.pts)" class="lw-wire-line" />
          <path :d="pathD(w.pts)" class="lw-wire-hit" />
          <circle :cx="w.pts[0].x" :cy="w.pts[0].y" r="2.6" class="lw-wire-dot" />
          <circle :cx="w.pts[w.pts.length - 1].x" :cy="w.pts[w.pts.length - 1].y" r="2.6" class="lw-wire-dot" />
        </g>

        <!-- Inline parts on wires -->
        <g v-for="i in inlines" :key="i.conn + i.x" :class="['lw-inline', `lw-s-${connById[i.conn].subsystem}`, connState(connById[i.conn])]">
          <rect :x="i.x - 12" :y="i.y - 4.5" width="24" height="9" rx="1.5" class="lw-resistor" />
          <text :x="i.x" :y="i.y - 9" text-anchor="middle" class="lw-inline-label">{{ i.label }}</text>
        </g>

        <!-- Supply flags -->
        <g
          v-for="f in flags"
          :key="f.conn.id"
          :class="['lw-flag', `lw-flag-${f.kind}`, connState(f.conn), f.conn.source !== 'code' ? 'is-unsure' : '']"
          tabindex="0"
          role="button"
          :aria-label="wireAria(f.conn)"
          @mouseenter="enter({ kind: 'conn', id: f.conn.id })"
          @mouseleave="leave"
          @focus="enter({ kind: 'conn', id: f.conn.id })"
          @blur="leave"
          @click.stop="pick({ kind: 'conn', id: f.conn.id })"
          @keydown="onKey($event, { kind: 'conn', id: f.conn.id })"
        >
          <template v-for="g in [flagGeo(f)]" :key="g.side">
            <path :d="`M${g.p.x} ${g.p.y} L${g.end.x} ${g.end.y}`" class="lw-flag-stem" />
            <g :transform="`translate(${g.end.x} ${g.end.y}) rotate(${{ t: 180, b: 0, l: 90, r: -90 }[g.side]})`">
              <template v-if="f.kind === 'gnd'">
                <path d="M-6 0h12M-4 3h8M-2 6h4" class="lw-flag-gnd" />
              </template>
              <template v-else>
                <path d="M-5 0h10" class="lw-flag-bar" />
              </template>
            </g>
            <text
              v-if="f.kind !== 'gnd'"
              :x="g.end.x + g.dir[0] * 4"
              :y="g.end.y + g.dir[1] * 7"
              :text-anchor="g.side === 'l' ? 'end' : g.side === 'r' ? 'start' : 'middle'"
              dominant-baseline="central"
              class="lw-flag-text"
            >
              {{ flagText(f) }}
            </text>
            <rect :x="Math.min(g.p.x, g.end.x) - 7" :y="Math.min(g.p.y, g.end.y) - 7" :width="Math.abs(g.end.x - g.p.x) + 14" :height="Math.abs(g.end.y - g.p.y) + 14" class="lw-hit-box" />
          </template>
        </g>

        <!-- Reserved pins: defined, never driven -->
        <g
          v-for="c in stubs"
          :key="c.id"
          :class="['lw-stub', `lw-s-${c.subsystem}`, connState(c)]"
          tabindex="0"
          role="button"
          :aria-label="`${megaPinLabel(c.from.pin)}: ${c.signal}, ${t('reservado', 'reserved')}`"
          @mouseenter="enter({ kind: 'conn', id: c.id })"
          @mouseleave="leave"
          @focus="enter({ kind: 'conn', id: c.id })"
          @blur="leave"
          @click.stop="pick({ kind: 'conn', id: c.id })"
          @keydown="onKey($event, { kind: 'conn', id: c.id })"
        >
          <template v-for="g in [stubGeo(c)]" :key="c.id">
            <path :d="`M${g.p.x} ${g.p.y} L${g.end.x} ${g.end.y}`" class="lw-stub-line" />
            <text :x="g.end.x" :y="g.end.y - 3" :transform="`rotate(-90 ${g.end.x} ${g.end.y - 3})`" dominant-baseline="central" class="lw-stub-text">
              {{ c.signal }}
            </text>
            <rect :x="g.p.x - 6" :y="g.end.y - 26" width="12" :height="g.p.y - g.end.y + 26" class="lw-hit-box" />
          </template>
        </g>

        <g v-for="o in outerLabels" :key="o.id" :class="['lw-outer-label', o.lit ? 'is-lit' : '']" aria-hidden="true">
          <rect :x="o.x - 2" :y="o.y - 5" width="13" height="10" rx="2" />
          <text :x="o.x + 4.5" :y="o.y + 0.3" text-anchor="middle" dominant-baseline="central">{{ o.label }}</text>
        </g>

        <!-- Label of the highlighted wire -->
        <template v-for="w in wires" :key="'lbl' + w.c.id">
          <g v-if="activeConns.has(w.c.id) && !filtered(w.c)" class="lw-wire-tag" :transform="`translate(${labelPoint(w.pts).x} ${labelPoint(w.pts).y})`">
            <rect :x="-(wireLabel(w.c).length * 3.4 + 7)" y="-9" :width="wireLabel(w.c).length * 6.8 + 14" height="18" rx="9" :class="`lw-s-${w.c.subsystem}`" />
            <text text-anchor="middle" dominant-baseline="central" y="0.5">{{ wireLabel(w.c) }}</text>
          </g>
        </template>
      </svg>
    </div>

    <!-- Details -->
    <div class="lw-panel" aria-live="polite">
      <template v-if="panel?.kind === 'conn'">
        <div class="lw-panel-head">
          <span :class="['lw-badge', `lw-s-${panel.c.subsystem}`]">{{ subsystems[panel.c.subsystem].label[L] }}</span>
          <strong class="lw-panel-title">{{ panel.c.signal }}</strong>
          <span :class="['lw-source', `is-${panel.c.source}`]">{{ sourceLabel[panel.c.source][L] }}</span>
        </div>
        <dl class="lw-dl">
          <dt>{{ t('Desde', 'From') }}</dt>
          <dd>{{ panel.ends[0].part }} · <code>{{ panel.ends[0].pin }}</code></dd>
          <dt>{{ t('Hasta', 'To') }}</dt>
          <dd>{{ panel.ends[1].part }} · <code>{{ panel.ends[1].pin }}</code></dd>
          <dt>{{ t('Tensión', 'Voltage') }}</dt>
          <dd>{{ tr(panel.c.voltage, L) }}</dd>
          <dt>{{ t('Firmware', 'Firmware') }}</dt>
          <dd>{{ tr(panel.c.firmware, L) }}</dd>
          <template v-if="panel.c.notes">
            <dt>{{ t('Notas', 'Notes') }}</dt>
            <dd>{{ tr(panel.c.notes, L) }}</dd>
          </template>
          <template v-if="panel.c.ref">
            <dt>{{ t('Fuente', 'Source') }}</dt>
            <dd><code>{{ panel.c.ref }}</code></dd>
          </template>
        </dl>
      </template>
      <template v-else-if="panel?.kind === 'part'">
        <div class="lw-panel-head">
          <span :class="['lw-badge', `lw-s-${panel.p.subsystem}`]">{{ subsystems[panel.p.subsystem].label[L] }}</span>
          <strong class="lw-panel-title">{{ panel.p.name[L] }}</strong>
          <span v-if="panel.p.model" class="lw-panel-model">{{ panel.p.model[L] }}</span>
          <span :class="['lw-source', `is-${panel.p.source === 'code' ? (panel.p.modelSource ?? 'code') : panel.p.source}`]">
            {{ sourceLabel[panel.p.source === 'code' ? (panel.p.modelSource ?? 'code') : panel.p.source][L] }}
          </span>
        </div>
        <p class="lw-panel-text">{{ panel.p.role[L] }}</p>
        <p v-if="panel.p.id !== 'mega'" class="lw-panel-text lw-muted">
          {{ panel.list.length }} {{ t('conexiones', 'connections') }}:
          <template v-for="(c, i) in panel.list" :key="c.id">
            <button type="button" class="lw-link" @click.stop="pick({ kind: 'conn', id: c.id })">{{ c.signal }}</button
            ><span v-if="i < panel.list.length - 1">, </span>
          </template>
        </p>
      </template>
      <p v-else class="lw-panel-hint">
        {{
          t(
            'Pasá el cursor o tocá un cable, un pin o una parte para ver qué hace. Un toque lo deja fijo; Esc lo suelta.',
            'Hover or tap a wire, a pin or a part to see what it does. A tap keeps it; Esc lets go.'
          )
        }}
      </p>
    </div>

    <div v-if="!focus" class="lw-legend" aria-hidden="false">
      <span><svg width="34" height="10" aria-hidden="true"><path d="M2 5h30" class="lw-legend-solid" /></svg>{{ t('Del firmware', 'From the firmware') }}</span>
      <span><svg width="34" height="10" aria-hidden="true"><path d="M2 5h30" class="lw-legend-dashed" /></svg>{{ t('Por confirmar (hardware.md o sin fuente)', 'To confirm (hardware.md or no source)') }}</span>
      <span><svg width="16" height="14" aria-hidden="true"><path d="M8 1v5M2 6h12M4 9h8M6 12h4" class="lw-legend-gnd" /></svg>{{ t('Masa común', 'Common ground') }}</span>
      <span><svg width="16" height="14" aria-hidden="true"><path d="M8 13V5M3 5h10" class="lw-legend-gnd" /></svg>{{ t('12V / 5V: va a esa fuente', '12V / 5V: goes to that supply') }}</span>
      <span><svg width="22" height="14" aria-hidden="true"><rect x="1" y="1" width="20" height="12" :fill="`url(#${uid}-hatch)`" class="lw-legend-mains" /></svg>{{ t('Tensión de red', 'Mains voltage') }}</span>
    </div>
  </div>
</template>
