<script setup lang="ts">
// Pololu-format stepper driver carrier (2 × 8 pins, 0.6" × 0.8"), lying down. hardware.md
// names it a TMC2208; the drawing is the common carrier, not a specific brand.
import { PITCH } from './geometry'
const xs = Array.from({ length: 8 }, (_, i) => 6.55 + i * PITCH)
</script>

<template>
  <g class="lw-driver">
    <rect width="102" height="76" rx="3" class="lw-pcb-purple" />
    <rect x="4" y="1" width="94" height="11" rx="1" class="lw-header" />
    <rect x="4" y="64" width="94" height="11" rx="1" class="lw-header" />
    <template v-for="x in xs" :key="x">
      <rect :x="x - 3" y="3.35" width="6" height="6" class="lw-pin-idle" />
      <rect :x="x - 3" y="66.65" width="6" height="6" class="lw-pin-idle" />
    </template>
    <!-- driver chip with its thermal pad, and the current-limit potentiometer -->
    <rect x="43" y="33" width="26" height="24" rx="2" class="lw-black" />
    <rect x="50" y="39" width="12" height="12" class="lw-black-2" />
    <circle cx="83" cy="34" r="5" class="lw-pot" />
    <path d="M79.5 34h7" class="lw-pot-slot" />
  </g>
</template>
