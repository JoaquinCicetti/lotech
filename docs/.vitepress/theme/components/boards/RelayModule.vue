<script setup lang="ts">
// A one-channel relay module: the screw terminal (mains side) top left, the coil side and the
// 3-pin header bottom right.
</script>

<template>
  <g class="lw-relay">
    <rect width="170" height="95" rx="4" class="lw-pcb-blue" />
    <rect x="2" y="2" width="56" height="26" rx="2" class="lw-terminal" />
    <g v-for="x in [15, 30, 45]" :key="x">
      <circle :cx="x" cy="13" r="5.5" class="lw-screw" />
      <path :d="`M${x - 3.5} 13h7`" class="lw-screw-slot" />
    </g>
    <rect x="62" y="12" width="74" height="58" rx="3" class="lw-relay-can" />
    <text x="99" y="45" class="lw-relay-text" text-anchor="middle">RELAY</text>
    <circle cx="150" cy="20" r="4" class="lw-led-red" />
    <rect x="110" y="82" width="45" height="12" rx="1" class="lw-header" />
    <path d="M60 6 V92" class="lw-isolation" />
  </g>
</template>
