<script setup lang="ts">
// A zoomed view of one group of parts (see `groups` in wiring.ts) and its pin table.
import { computed } from 'vue'
import PinTable from './PinTable.vue'
import WiringDiagram from './WiringDiagram.vue'
import { groups } from './wiring'

const props = withDefaults(defineProps<{ group: string; table?: boolean }>(), { table: true })
const focus = computed(() => groups[props.group] ?? [props.group])
</script>

<template>
  <WiringDiagram :focus="focus" />
  <PinTable v-if="table" :group="group" />
</template>
