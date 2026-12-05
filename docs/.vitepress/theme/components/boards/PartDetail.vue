<script setup lang="ts">
// A zoomed view of one group of parts (see `groups` in wiring.ts) and its pin table.
import { computed } from 'vue'
import PinTable from './PinTable.vue'
import WiringDiagram from './WiringDiagram.vue'
import { groups, type Lang } from './wiring'

const props = withDefaults(defineProps<{ group: string; lang?: Lang; table?: boolean }>(), { table: true })
const focus = computed(() => groups[props.group] ?? [props.group])
</script>

<template>
  <WiringDiagram :focus="focus" :lang="lang" />
  <PinTable v-if="table" :group="group" :lang="lang" />
</template>
