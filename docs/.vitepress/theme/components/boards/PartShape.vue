<script setup lang="ts">
// One part on a drawing: its body, its pins with their labels, its caption, and the hit area
// that makes it hoverable and focusable.
import { computed } from 'vue'
import Hx711Board from './Hx711Board.vue'
import MegaBoard from './MegaBoard.vue'
import OledModule from './OledModule.vue'
import PartSymbol from './PartSymbol.vue'
import RelayModule from './RelayModule.vue'
import StepperDriver from './StepperDriver.vue'
import Vl53l0xBoard from './Vl53l0xBoard.vue'
import { shapes, type PinGeo } from './geometry'
import { sourceLabel, type Part, type Subsystem } from './wiring'
import { useLocalize, type Localized } from '../../i18n'

export type Caption = 'above' | 'below' | 'left' | 'right' | 'inside' | 'none' | { x: number; y: number; anchor: string }

const props = withDefaults(
  defineProps<{
    part: Part
    x: number
    y: number
    state?: 'idle' | 'active' | 'dim'
    /** Connected pins and their subsystem */
    pinSubs?: Record<string, Subsystem>
    activePins?: string[]
    reservedPins?: string[]
    caption?: Caption
    /** Replaces the name and model in the caption */
    captionLines?: string[]
  }>(),
  { state: 'idle', pinSubs: () => ({}), activePins: () => [], reservedPins: () => [], caption: 'below' }
)
const emit = defineEmits<{
  (e: 'enter'): void
  (e: 'leave'): void
  (e: 'pick'): void
  (e: 'pin', pin: string | null): void
  (e: 'pickPin', pin: string): void
}>()

const shape = computed(() => shapes[props.part.kind])
const boards = { driver: StepperDriver, hx711: Hx711Board, vl53: Vl53l0xBoard, relay: RelayModule, oled: OledModule }
const body = computed(() => (boards as Record<string, unknown>)[props.part.kind])
const hideLabels = ['loadcell', 'button', 'sensor', 'solenoid', 'pc', 'ledstrip']
const unsure = computed(() => props.part.source !== 'code')
const t = useLocalize()

const text = {
  toConfirm: { es: '(por confirmar)', en: '(to confirm)' }
} satisfies Record<string, Localized>

const pins = computed(() =>
  Object.entries(shape.value.pins).filter(([name]) => !['N2', 'L2'].includes(name)) as [string, PinGeo][]
)

function label(p: PinGeo) {
  // Labels sit inside the part, next to the pin
  const d = 8
  if (p.side === 't') return { x: p.x, y: p.y + d, rot: `rotate(-90 ${p.x} ${p.y + d})`, anchor: 'end' }
  if (p.side === 'b') return { x: p.x, y: p.y - d, rot: `rotate(-90 ${p.x} ${p.y - d})`, anchor: 'start' }
  if (p.side === 'l') return { x: p.x + d, y: p.y, rot: '', anchor: 'start' }
  return { x: p.x - d, y: p.y, rot: '', anchor: 'end' }
}

const pinText = (name: string) => (name === 'GND2' ? 'GND' : name.replace('-', '−'))

const cap = computed(() => {
  const { w, h } = shape.value
  const lines = [t(props.part.name)]
  if (props.captionLines) lines.splice(0, 1, ...props.captionLines)
  else if (props.part.model) {
    const model = t(props.part.model)
    const sure = (props.part.modelSource ?? props.part.source) === 'code'
    lines.push(sure ? model : `${model} ${t(text.toConfirm)}`)
  } else if (unsure.value) lines.push(t(text.toConfirm))
  const gap = 16
  const c = props.caption
  if (typeof c === 'object') return { ...c, lines }
  switch (c) {
    case 'inside':
      return { x: w / 2, y: h / 2 + 4 - (lines.length - 1) * 6.5, anchor: 'middle', lines }
    case 'above':
      return { x: w / 2, y: -gap - (lines.length - 1) * 13, anchor: 'middle', lines }
    case 'left':
      return { x: -gap, y: h / 2 - (lines.length - 1) * 6.5, anchor: 'end', lines }
    case 'right':
      return { x: w + gap, y: h / 2 - (lines.length - 1) * 6.5, anchor: 'start', lines }
    default:
      return { x: w / 2, y: h + gap + 9, anchor: 'middle', lines }
  }
})

const ariaLabel = computed(
  () =>
    `${t(props.part.name)}${props.part.model ? `, ${t(props.part.model)}` : ''}${
      unsure.value ? `. ${t(sourceLabel[props.part.source])}` : ''
    }`
)

function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    emit('pick')
  }
}
</script>

<template>
  <g
    :transform="`translate(${x} ${y})`"
    :class="['lw-part', `lw-kind-${part.kind}`, `is-${state}`, unsure ? 'is-unsure' : '', part.mains ? 'is-mains' : '']"
  >
    <g
      class="lw-part-hit"
      tabindex="0"
      role="button"
      :aria-label="ariaLabel"
      @mouseenter="emit('enter')"
      @mouseleave="emit('leave')"
      @focus="emit('enter')"
      @blur="emit('leave')"
      @click.stop="emit('pick')"
      @keydown="onKey"
    >
      <rect
        class="lw-part-focus"
        :x="-6"
        :y="-6"
        :width="shape.w + 12"
        :height="shape.h + 12"
        rx="8"
      />
      <MegaBoard
        v-if="part.kind === 'mega'"
        :used="pinSubs"
        :active="activePins"
        :reserved="reservedPins"
        @pin="(p) => emit('pin', p)"
        @pick="(p) => emit('pickPin', p)"
      />
      <component :is="body" v-else-if="body" />
      <PartSymbol v-else :kind="part.kind" :id="part.id" />
      <rect
        v-if="unsure"
        class="lw-unsure-outline"
        :x="-3"
        :y="-3"
        :width="shape.w + 6"
        :height="shape.h + 6"
        rx="6"
      />
    </g>

    <template v-if="part.kind !== 'mega'">
      <g
        v-for="[name, p] in pins"
        :key="name"
        :class="[
          'lw-part-pin',
          pinSubs[name] ? `lw-s-${pinSubs[name]} is-used` : '',
          activePins.includes(name) ? 'is-active' : ''
        ]"
        @mouseenter="pinSubs[name] && emit('pin', name)"
        @mouseleave="pinSubs[name] && emit('pin', null)"
        @click.stop="pinSubs[name] && emit('pickPin', name)"
      >
        <rect :x="p.x - 3.6" :y="p.y - 3.6" width="7.2" height="7.2" rx="1" class="lw-pin" />
        <text
          v-if="!hideLabels.includes(part.kind)"
          :x="label(p).x"
          :y="label(p).y"
          :transform="label(p).rot || undefined"
          :text-anchor="label(p).anchor"
          dominant-baseline="central"
          class="lw-pin-label"
        >
          {{ pinText(name) }}
        </text>
      </g>
    </template>

    <text
      v-if="caption !== 'none'"
      :x="cap.x"
      :y="cap.y"
      :text-anchor="cap.anchor"
      :class="['lw-caption', caption === 'inside' ? 'is-inside' : '']"
    >
      <tspan v-for="(line, i) in cap.lines" :key="i" :x="cap.x" :dy="i ? 13 : 0" :class="i ? 'lw-caption-sub' : ''">
        {{ line }}
      </tspan>
    </text>
  </g>
</template>
