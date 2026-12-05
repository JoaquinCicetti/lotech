<script setup lang="ts">
// Simple drawings for the parts that are not circuit boards: motors, solenoids, the load cell,
// buttons, the LED strip, supplies. They are symbols, not to scale.
import type { PartKind } from './wiring'

defineProps<{ kind: PartKind; id: string }>()
const leds = [0, 1, 2, 3]
</script>

<template>
  <!-- NEMA 17 stepper, seen from the front -->
  <g v-if="kind === 'stepper'" class="lw-sym">
    <rect width="80" height="72" rx="6" class="lw-metal-body" />
    <circle v-for="c in [[9, 9], [71, 9], [9, 63], [71, 63]]" :key="c.join()" :cx="c[0]" :cy="c[1]" r="3" class="lw-hole" />
    <circle cx="40" cy="36" r="17" class="lw-sym-fill" />
    <circle cx="40" cy="36" r="5" class="lw-shaft" />
    <rect x="18" y="72" width="44" height="8" rx="1" class="lw-black" />
  </g>

  <!-- MOSFET switch module: the exact board is to confirm -->
  <g v-else-if="kind === 'mosfet'" class="lw-sym">
    <rect width="80" height="56" rx="4" class="lw-sym-fill" />
    <!-- n-channel MOSFET symbol -->
    <g class="lw-sym-line" transform="translate(30 14)">
      <path d="M0 14h8M8 4v20M12 2v6M12 11v6M12 20v6M12 5h10v-5M12 23h10v5M12 14h10v9" />
      <path d="M12 14l5 -3v6z" class="lw-sym-solid" />
    </g>
  </g>

  <!-- Solenoid: coil, plunger and the flyback diode hardware.md asks for -->
  <g v-else-if="kind === 'solenoid'" class="lw-sym">
    <rect x="8" y="10" width="48" height="38" rx="3" class="lw-sym-fill" />
    <path d="M14 14v30M20 14v30M26 14v30M32 14v30M38 14v30M44 14v30M50 14v30" class="lw-coil" />
    <rect x="26" y="0" width="12" height="16" rx="1" class="lw-shaft" />
    <path d="M32 48v22" class="lw-sym-line" />
    <g class="lw-diode" transform="translate(56 20)">
      <path d="M0 0v20M-5 13h10M-5 6h10l-5 7z" />
    </g>
  </g>

  <!-- AC motor of the grinder -->
  <g v-else-if="kind === 'grinder'" class="lw-sym">
    <rect width="110" height="110" rx="8" class="lw-sym-fill lw-mains-fill" />
    <circle cx="58" cy="52" r="32" class="lw-sym-line lw-sym-white" />
    <text x="58" y="50" class="lw-sym-big" text-anchor="middle">M</text>
    <path d="M45 66q6.5 -8 13 0t13 0" class="lw-sym-line" />
  </g>

  <!-- Mains inlet -->
  <g v-else-if="kind === 'mains'" class="lw-sym">
    <rect width="100" height="60" rx="6" class="lw-sym-fill lw-mains-fill" />
  </g>

  <!-- Load cell: an aluminium bar with the strain gauges and its four wires -->
  <g v-else-if="kind === 'loadcell'" class="lw-sym">
    <path d="M20.75 0v16" stroke="#d62828" class="lw-cell-wire" />
    <path d="M33.45 0v16" stroke="#222" class="lw-cell-wire lw-cell-black" />
    <path d="M46.15 0v16" stroke="#f4f4f4" class="lw-cell-wire lw-cell-white" />
    <path d="M58.85 0v16" stroke="#2a9d3a" class="lw-cell-wire" />
    <rect x="0" y="16" width="220" height="40" rx="3" class="lw-alu" />
    <circle cx="88" cy="36" r="10" class="lw-alu-hole" />
    <circle cx="132" cy="36" r="10" class="lw-alu-hole" />
    <rect x="83" y="26" width="54" height="20" class="lw-alu-hole" />
    <rect x="100" y="18" width="20" height="7" rx="1" class="lw-gauge" />
    <circle cx="18" cy="36" r="4" class="lw-hole" />
    <circle cx="36" cy="36" r="4" class="lw-hole" />
    <circle cx="184" cy="36" r="4" class="lw-hole" />
    <circle cx="202" cy="36" r="4" class="lw-hole" />
  </g>

  <!-- Buttons: a red mushroom on yellow for the emergency stop, a green push button for start -->
  <g v-else-if="kind === 'button'" class="lw-sym">
    <rect width="70" height="70" rx="8" :class="id === 'btnStop' ? 'lw-estop-base' : 'lw-sym-fill'" />
    <circle cx="35" cy="35" r="24" :class="id === 'btnStop' ? 'lw-estop-cap' : 'lw-start-cap'" />
    <circle cx="35" cy="35" r="16" :class="id === 'btnStop' ? 'lw-estop-cap-2' : 'lw-start-cap-2'" />
    <text v-if="id !== 'btnStop'" x="35" y="39" class="lw-cap-text" text-anchor="middle">I</text>
  </g>

  <!-- A sensor that does not exist yet -->
  <g v-else-if="kind === 'sensor'" class="lw-sym">
    <rect width="122" height="30" rx="4" class="lw-sym-fill lw-ghost" />
  </g>

  <!-- WS2812B strip: a few LEDs shown out of thirty -->
  <g v-else-if="kind === 'ledstrip'" class="lw-sym">
    <rect width="150" height="40" rx="3" class="lw-strip" />
    <g v-for="i in leds" :key="i">
      <rect :x="12 + i * 24" y="11" width="18" height="18" rx="2" class="lw-led-pkg" />
      <circle :cx="21 + i * 24" cy="20" r="5" :class="`lw-led lw-led-${i % 3}`" />
    </g>
    <text x="126" y="24" class="lw-strip-text" text-anchor="end">×30</text>
  </g>

  <!-- Computer with the app -->
  <g v-else-if="kind === 'pc'" class="lw-sym">
    <rect x="10" y="0" width="100" height="62" rx="4" class="lw-sym-fill" />
    <rect x="16" y="6" width="88" height="50" rx="2" class="lw-pc-screen" />
    <path d="M0 66h120l-8 10H8z" class="lw-sym-fill" />
    <text x="60" y="36" class="lw-sym-text" text-anchor="middle">Lotech</text>
  </g>

  <!-- 12 V supply -->
  <g v-else-if="kind === 'psu'" class="lw-sym">
    <rect width="160" height="90" rx="4" class="lw-psu" />
    <g class="lw-psu-vents">
      <path v-for="i in 6" :key="i" :d="`M${18 + i * 10} 30v40`" />
    </g>
    <text x="120" y="50" class="lw-sym-text" text-anchor="middle">12 V ⎓</text>
  </g>

  <!-- LM2596 buck converter -->
  <g v-else-if="kind === 'buck'" class="lw-sym">
    <rect width="110" height="60" rx="3" class="lw-pcb-blue" />
    <rect x="16" y="10" width="26" height="20" rx="2" class="lw-black" />
    <circle cx="70" cy="22" r="11" class="lw-inductor" />
    <rect x="80" y="38" width="12" height="12" class="lw-pot-box" />
    <text x="40" y="49" class="lw-silk lw-tiny" text-anchor="middle">LM2596</text>
  </g>
</template>
