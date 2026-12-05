<script setup lang="ts">
// Arduino Mega 2560, top view, roughly to scale (5 px per mm). Every header pin is drawn with
// its silkscreen label; the pins the machine uses get the colour of their subsystem.
import { computed } from 'vue'
import { MM, megaPinList, shapes } from './geometry'
import type { Subsystem } from './wiring'

const props = defineProps<{
  /** Pin id → subsystem, for the pins the machine uses */
  used: Record<string, Subsystem>
  /** Pin ids to emphasise */
  active?: string[]
  /** Pin ids that are defined but not driven */
  reserved?: string[]
}>()
const emit = defineEmits<{ (e: 'pin', id: string | null): void; (e: 'pick', id: string): void }>()

const W = shapes.mega.w
const H = shapes.mega.h
const activeSet = computed(() => new Set(props.active ?? []))
const reservedSet = computed(() => new Set(props.reserved ?? []))

// Header bodies: [x, y, w, h] in mm
const headers: [number, number, number, number][] = [
  [17.5, 1.27, 10 * 2.54, 2.54],
  [44.45, 1.27, 8 * 2.54, 2.54],
  [66.29, 1.27, 8 * 2.54, 2.54],
  [26.67, 49.53, 8 * 2.54, 2.54],
  [49.53, 49.53, 8 * 2.54, 2.54],
  [72.39, 49.53, 8 * 2.54, 2.54],
  [92.71, 2.54, 2 * 2.54, 18 * 2.54]
]
const holes: [number, number][] = [
  [13.97, 2.54],
  [15.24, 50.8],
  [66.04, 7.62],
  [66.04, 35.56],
  [99.06, 50.8]
]

function labelAttrs(p: (typeof megaPinList)[number]) {
  if (p.header === 'top') return { x: p.x, y: p.y + 9, rot: `rotate(-90 ${p.x} ${p.y + 9})`, anchor: 'end' }
  if (p.header === 'bottom') return { x: p.x, y: p.y - 9, rot: `rotate(-90 ${p.x} ${p.y - 9})`, anchor: 'start' }
  const inner = p.x < 95 * MM
  return { x: inner ? p.x - 9 : p.x + 9, y: p.y, rot: '', anchor: inner ? 'end' : 'start' }
}
</script>

<template>
  <g class="lw-mega">
    <!-- Board -->
    <rect :width="W" :height="H" rx="10" class="lw-mega-pcb" />
    <rect x="4" y="4" :width="W - 8" :height="H - 8" rx="7" class="lw-mega-edge" />
    <circle v-for="(h, i) in holes" :key="'h' + i" :cx="h[0] * MM" :cy="h[1] * MM" r="8" class="lw-hole" />

    <!-- USB-B and barrel jack, sticking out of the left edge -->
    <g>
      <rect :x="-6.2 * MM" :y="9.4 * MM" :width="16 * MM" :height="12 * MM" rx="2" class="lw-metal" />
      <rect :x="-6.2 * MM + 6" :y="9.4 * MM + 14" :width="16" :height="32" rx="2" class="lw-metal-dark" />
      <text :x="3 * MM" :y="23.6 * MM" class="lw-silk" text-anchor="middle">USB</text>
      <rect :x="-1.8 * MM" :y="40 * MM" :width="14 * MM" :height="9 * MM" rx="2" class="lw-black" />
      <circle :cx="2 * MM" :cy="44.5 * MM" r="9" class="lw-black-2" />
    </g>

    <!-- Chips -->
    <rect :x="17 * MM" :y="11 * MM" :width="7 * MM" :height="7 * MM" class="lw-black" transform="rotate(45 102.5 72.5)" />
    <text :x="20.5 * MM" :y="22 * MM" class="lw-silk lw-tiny" text-anchor="middle">16U2</text>
    <g :transform="`rotate(45 ${54 * MM} ${27 * MM})`">
      <rect :x="47 * MM" :y="20 * MM" :width="14 * MM" :height="14 * MM" class="lw-black" />
      <circle :cx="48.6 * MM" :cy="21.6 * MM" r="3" class="lw-black-2" />
    </g>
    <text :x="54 * MM" :y="27.6 * MM" class="lw-chip-text" text-anchor="middle">ATmega2560</text>
    <ellipse :cx="35 * MM" :cy="30 * MM" rx="15" ry="6" class="lw-metal" />
    <!-- Reset button -->
    <rect :x="5 * MM" :y="2 * MM" :width="6 * MM" :height="6 * MM" rx="2" class="lw-metal" />
    <circle :cx="8 * MM" :cy="5 * MM" r="9" class="lw-reset" />
    <!-- ICSP headers -->
    <g v-for="(o, i) in [[30, 9.5], [79, 25]]" :key="'icsp' + i">
      <rect :x="o[0] * MM" :y="o[1] * MM" :width="2 * 2.54 * MM" :height="3 * 2.54 * MM" class="lw-header" />
      <template v-for="c in 2" :key="c">
        <rect
          v-for="r in 3"
          :key="r"
          :x="(o[0] + (c - 0.5) * 2.54) * MM - 2.5"
          :y="(o[1] + (r - 0.5) * 2.54) * MM - 2.5"
          width="5"
          height="5"
          class="lw-pin-idle"
        />
      </template>
    </g>

    <!-- Branding -->
    <text :x="30 * MM" :y="36.5 * MM" class="lw-brand">ARDUINO</text>
    <text :x="30 * MM" :y="40.5 * MM" class="lw-brand-sub">MEGA 2560</text>

    <!-- Headers -->
    <rect
      v-for="(h, i) in headers"
      :key="'hd' + i"
      :x="h[0] * MM"
      :y="h[1] * MM"
      :width="h[2] * MM"
      :height="h[3] * MM"
      class="lw-header"
    />

    <!-- Pins -->
    <g
      v-for="p in megaPinList"
      :key="p.id"
      :class="[
        'lw-mega-pin',
        used[p.id] ? `lw-s-${used[p.id]} is-used` : '',
        activeSet.has(p.id) ? 'is-active' : '',
        reservedSet.has(p.id) ? 'is-reserved' : ''
      ]"
      @mouseenter="used[p.id] && emit('pin', p.id)"
      @mouseleave="used[p.id] && emit('pin', null)"
      @click="used[p.id] && emit('pick', p.id)"
    >
      <rect :x="p.x - 4.2" :y="p.y - 4.2" width="8.4" height="8.4" rx="1" class="lw-pin" />
      <text
        v-if="p.label && !(p.header === 'right' && /^(5V|GND)_R1$/.test(p.id))"
        :x="labelAttrs(p).x"
        :y="labelAttrs(p).y"
        :transform="labelAttrs(p).rot || undefined"
        :text-anchor="labelAttrs(p).anchor"
        dominant-baseline="central"
        class="lw-mega-label"
      >
        {{ p.label }}
      </text>
    </g>
  </g>
</template>
