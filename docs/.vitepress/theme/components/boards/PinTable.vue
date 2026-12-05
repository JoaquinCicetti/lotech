<script setup lang="ts">
// The pin table of one group of parts, generated from wiring.ts.
import { useData } from 'vitepress'
import { computed } from 'vue'
import { conns, groups, partById, pinLabel, sourceLabel, tr, type Lang } from './wiring'

const props = defineProps<{ group: string; lang?: Lang }>()
const { lang: siteLang } = useData()
const L = computed<Lang>(() => props.lang ?? (siteLang.value.startsWith('en') ? 'en' : 'es'))
const t = (es: string, en: string) => (L.value === 'en' ? en : es)

const rows = computed(() => {
  const ids = new Set(groups[props.group] ?? [props.group])
  return conns
    .filter((c) => ids.has(c.from.part) || ids.has(c.to.part))
    .map((c) => {
      // Write each row from the Arduino's side when it has one
      const [a, b] = c.to.part === 'mega' ? [c.to, c.from] : [c.from, c.to]
      return {
        c,
        from: `${partById[a.part].name[L.value]}`,
        fromPin: pinLabel(a).replace('-', '−'),
        to: `${partById[b.part].name[L.value]}`,
        toPin: pinLabel(b).replace('-', '−')
      }
    })
})
</script>

<template>
  <table class="lw-table">
    <thead>
      <tr>
        <th>{{ t('Desde', 'From') }}</th>
        <th>{{ t('Hasta', 'To') }}</th>
        <th>{{ t('Señal', 'Signal') }}</th>
        <th>{{ t('Tensión', 'Voltage') }}</th>
        <th>{{ t('Qué hace', 'What it does') }}</th>
        <th>{{ t('Fuente', 'Source') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="r in rows" :key="r.c.id" :class="r.c.source !== 'code' ? 'is-unsure' : ''">
        <td>{{ r.from }} <code>{{ r.fromPin }}</code></td>
        <td>{{ r.to }} <code>{{ r.toPin }}</code></td>
        <td><code>{{ r.c.signal }}</code></td>
        <td>{{ tr(r.c.voltage, L) }}</td>
        <td>
          {{ tr(r.c.firmware, L) }}
          <template v-if="r.c.notes"><br /><small>{{ tr(r.c.notes, L) }}</small></template>
        </td>
        <td>
          <span :class="['lw-tag', `is-${r.c.source}`]">{{ sourceLabel[r.c.source][L] }}</span>
          <template v-if="r.c.ref"><br /><small><code>{{ r.c.ref }}</code></small></template>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.lw-table {
  font-size: 13px;
}

.lw-table td {
  vertical-align: top;
}

.lw-table td:first-child,
.lw-table td:nth-child(2) {
  min-width: 140px;
}

.lw-table td:nth-child(5) {
  min-width: 260px;
}

.lw-table small {
  color: var(--vp-c-text-2);
}

.lw-tag {
  display: inline-block;
  white-space: nowrap;
  font-size: 12px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid var(--vp-c-green-2, #18794e);
  color: var(--vp-c-green-1, #18794e);
}

.lw-tag.is-docs,
.lw-tag.is-tbc {
  border-style: dashed;
  border-color: var(--vp-c-warning-2, #b45309);
  color: var(--vp-c-warning-1, #b45309);
}
</style>
