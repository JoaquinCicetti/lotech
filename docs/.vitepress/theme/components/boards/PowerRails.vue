<script setup lang="ts">
// What hangs on each supply rail, generated from wiring.ts.
import { useData } from 'vitepress'
import { computed } from 'vue'
import { conns, partById, sourceLabel, type Conn, type Lang } from './wiring'

const props = defineProps<{ lang?: Lang }>()
const { lang: siteLang } = useData()
const L = computed<Lang>(() => props.lang ?? (siteLang.value.startsWith('en') ? 'en' : 'es'))
const t = (es: string, en: string) => (L.value === 'en' ? en : es)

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
    { name: t('Red eléctrica', 'Mains'), items: [...list('mains', 'L'), ...list('mains', 'N')].filter((x, i, a) => a.findIndex((y) => y.end.part === x.end.part) === i) },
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
        <th>{{ t('Línea', 'Rail') }}</th>
        <th>{{ t('Qué se conecta', 'What connects to it') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="r in rails" :key="r.name">
        <td><strong>{{ r.name }}</strong></td>
        <td>
          <template v-for="(x, i) in r.items" :key="x.c.id">
            {{ partById[x.end.part].name[L] }} <code>{{ x.end.pin === 'COM' ? 'COM' : x.end.pin }}</code>
            <em v-if="x.c.source !== 'code'" class="lw-rail-tbc">({{ sourceLabel[x.c.source][L].toLowerCase() }})</em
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
