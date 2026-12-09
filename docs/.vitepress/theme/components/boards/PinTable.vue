<script setup lang="ts">
// The pin table of one group of parts, generated from wiring.ts.
import { computed } from 'vue'
import { conns, groups, partById, pinLabel, sourceLabel } from './wiring'
import { useLocalize, type Localized } from '../../i18n'

const props = defineProps<{ group: string }>()
const t = useLocalize()

const text = {
  from: { es: 'Desde', en: 'From' },
  to: { es: 'Hasta', en: 'To' },
  signal: { es: 'Señal', en: 'Signal' },
  voltage: { es: 'Tensión', en: 'Voltage' },
  whatItDoes: { es: 'Qué hace', en: 'What it does' },
  source: { es: 'Fuente', en: 'Source' }
} satisfies Record<string, Localized>

const rows = computed(() => {
  const ids = new Set(groups[props.group] ?? [props.group])
  return conns
    .filter((c) => ids.has(c.from.part) || ids.has(c.to.part))
    .map((c) => {
      // Write each row from the Arduino's side when it has one
      const [a, b] = c.to.part === 'mega' ? [c.to, c.from] : [c.from, c.to]
      return {
        c,
        from: `${t(partById[a.part].name)}`,
        fromPin: pinLabel(a).replace('-', '−'),
        to: `${t(partById[b.part].name)}`,
        toPin: pinLabel(b).replace('-', '−')
      }
    })
})
</script>

<template>
  <table class="lw-table">
    <thead>
      <tr>
        <th>{{ t(text.from) }}</th>
        <th>{{ t(text.to) }}</th>
        <th>{{ t(text.signal) }}</th>
        <th>{{ t(text.voltage) }}</th>
        <th>{{ t(text.whatItDoes) }}</th>
        <th>{{ t(text.source) }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="r in rows" :key="r.c.id" :class="r.c.source !== 'code' ? 'is-unsure' : ''">
        <td>{{ r.from }} <code>{{ r.fromPin }}</code></td>
        <td>{{ r.to }} <code>{{ r.toPin }}</code></td>
        <td><code>{{ r.c.signal }}</code></td>
        <td>{{ t(r.c.voltage) }}</td>
        <td>
          {{ t(r.c.firmware) }}
          <template v-if="r.c.notes"><br /><small>{{ t(r.c.notes) }}</small></template>
        </td>
        <td>
          <span :class="['lw-tag', `is-${r.c.source}`]">{{ t(sourceLabel[r.c.source]) }}</span>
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
