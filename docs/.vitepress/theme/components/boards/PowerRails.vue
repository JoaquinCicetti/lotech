<script setup lang="ts">
// What hangs on each supply rail, generated from wiring.ts.
import { computed } from 'vue'
import { conns, partById, sourceLabel, type Conn } from './wiring'
import { useLocalize, type Localized } from '../../i18n'

const t = useLocalize()

const text = {
  mains: { es: 'Red eléctrica', en: 'Mains' },
  rail: { es: 'Línea', en: 'Rail' },
  whatConnectsTo: { es: 'Qué se conecta', en: 'What connects to it' }
} satisfies Record<string, Localized>

const rails = computed(() => {
  const on = (part: string, pin: string) =>
    conns.filter(
      (c) => (c.to.part === part && c.to.pin === pin) || (c.from.part === part && c.from.pin === pin)
    )
  const user = (c: Conn, part: string) => (c.from.part === part ? c.to : c.from)
  const list = (part: string, pin: string, exclude: string[] = []) =>
    on(part, pin)
      .map((c) => ({ c, end: user(c, part) }))
      .filter(({ end }) => !exclude.includes(end.part))
  return [
    { name: t(text.mains), items: [...list('mains', 'L'), ...list('mains', 'N')].filter((x, i, a) => a.findIndex((y) => y.end.part === x.end.part) === i) },
    { name: '+12 V', items: list('psu12', '+V') },
    { name: '+5 V', items: list('buck', 'OUT+') },
    { name: 'GND', items: [...list('gnd', 'GND'), ...list('buck', 'OUT-'), ...list('psu12', '-V')] }
  ]
})
</script>

<template>
  <table>
    <thead>
      <tr>
        <th>{{ t(text.rail) }}</th>
        <th>{{ t(text.whatConnectsTo) }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="r in rails" :key="r.name">
        <td><strong>{{ r.name }}</strong></td>
        <td>
          <template v-for="(x, i) in r.items" :key="x.c.id">
            {{ t(partById[x.end.part].name) }} <code>{{ x.end.pin === 'COM' ? 'COM' : x.end.pin }}</code>
            <em v-if="x.c.source !== 'code'" class="lw-rail-tbc">({{ t(sourceLabel[x.c.source]).toLowerCase() }})</em
            ><span v-if="i < r.items.length - 1">; </span>
          </template>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.lw-rail-tbc {
  color: var(--vp-c-text-2);
  font-size: 0.9em;
}
</style>
