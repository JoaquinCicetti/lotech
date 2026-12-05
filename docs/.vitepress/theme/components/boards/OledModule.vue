<script setup lang="ts">
// The 0.96" 128 × 64 SPI OLED module (7 pins), header on top.
</script>

<template>
  <g class="lw-oled">
    <rect width="135" height="140" rx="4" class="lw-pcb-blue" />
    <circle cx="8" cy="8" r="4" class="lw-hole" />
    <circle cx="127" cy="8" r="4" class="lw-hole" />
    <circle cx="8" cy="132" r="4" class="lw-hole" />
    <circle cx="127" cy="132" r="4" class="lw-hole" />
    <rect x="22" y="1" width="91" height="12" rx="1" class="lw-header" />
    <rect x="8" y="36" width="119" height="78" rx="2" class="lw-black" />
    <rect x="14" y="44" width="107" height="62" class="lw-screen" />
    <g class="lw-screen-ink">
      <rect x="20" y="50" width="56" height="7" />
      <rect x="20" y="64" width="90" height="4" />
      <rect x="20" y="73" width="70" height="4" />
      <rect x="20" y="92" width="95" height="8" rx="1" class="lw-screen-bar" />
    </g>
  </g>
</template>
