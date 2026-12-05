<script setup lang="ts">
// The common green HX711 breakout, standing up: the Arduino header on top, the load cell
// terminals at the bottom.
</script>

<template>
  <g class="lw-hx711">
    <rect width="105" height="150" rx="3" class="lw-pcb-green" />
    <rect x="25" y="1" width="55" height="12" rx="1" class="lw-header" />
    <rect x="12" y="137" width="81" height="12" rx="1" class="lw-header" />
    <rect x="34" y="46" width="37" height="52" rx="2" class="lw-black" />
    <g class="lw-chip-legs">
      <path v-for="i in 8" :key="'l' + i" :d="`M30 ${48 + i * 5.6}h4`" />
      <path v-for="i in 8" :key="'r' + i" :d="`M71 ${48 + i * 5.6}h4`" />
    </g>
    <text x="52.5" y="75" class="lw-chip-text" text-anchor="middle" transform="rotate(-90 52.5 72)">HX711</text>
    <rect x="12" y="108" width="10" height="5" class="lw-smd" />
    <rect x="82" y="108" width="10" height="5" class="lw-smd" />
    <rect x="12" y="30" width="5" height="10" class="lw-smd" />
    <rect x="86" y="30" width="5" height="10" class="lw-smd" />
  </g>
</template>
