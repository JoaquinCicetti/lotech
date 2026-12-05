<script setup lang="ts">
// A VL53L0X breakout. Boards differ in size and pin order; check the silkscreen.
</script>

<template>
  <g class="lw-vl53">
    <rect width="90" height="66" rx="4" class="lw-pcb-violet" />
    <circle cx="8" cy="8" r="4" class="lw-hole" />
    <circle cx="82" cy="8" r="4" class="lw-hole" />
    <rect x="6" y="50" width="78" height="14" rx="1" class="lw-header" />
    <!-- the sensor: an emitter and a receiver window -->
    <rect x="31" y="12" width="28" height="16" rx="2" class="lw-black" />
    <circle cx="39" cy="20" r="4" class="lw-lens" />
    <circle cx="51" cy="20" r="4" class="lw-lens" />
  </g>
</template>
