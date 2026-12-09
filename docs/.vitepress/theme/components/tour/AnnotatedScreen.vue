<script setup lang="ts">
// One screenshot of the app with numbered markers, and a legend that explains each one.
// Pointing at a marker or at a legend entry highlights both, so the reader can go either way.
import { withBase } from 'vitepress'
import { useLocalize, type Localized } from '../../i18n'
import { computed, ref, useId } from 'vue'

export interface ScreenItem {
  /** Marker centre, in percent of the image width */
  x: number
  /** Marker centre, in percent of the image height */
  y: number
  label: string
  /** Plain text. **bold** and `code` are allowed. */
  text: string
}

const props = defineProps<{
  src: string
  alt: string
  items: ScreenItem[]
  caption?: string
}>()

const id = useId()
const t = useLocalize()
const fullSize: Localized = { es: 'Ver a tamaño completo', en: 'Open full size' }
const active = ref<number | null>(null)
const pinned = ref<number | null>(null)
const shown = computed(() => active.value ?? pinned.value)
const imageUrl = computed(() => withBase(props.src))

const escape = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** The only formatting the legend needs, without pulling in a Markdown parser */
const format = (text: string): string =>
  escape(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>')

const markerId = (index: number): string => `${id}-marker-${index}`
const entryId = (index: number): string => `${id}-entry-${index}`

/** A click keeps the highlight, so it stays after the pointer leaves. A second click clears it. */
const toggle = (index: number): void => {
  pinned.value = pinned.value === index ? null : index
}
</script>

<template>
  <figure class="annotated-screen">
    <div class="layout" :class="{ 'has-active': shown !== null }">
      <div class="stage">
        <img :src="imageUrl" :alt="alt" loading="lazy" decoding="async" />
        <button
          v-for="(item, index) in items"
          :id="markerId(index)"
          :key="index"
          type="button"
          class="marker"
          :class="{ active: shown === index }"
          :style="{ left: `${item.x}%`, top: `${item.y}%` }"
          :aria-label="`${index + 1}: ${item.label}`"
          :aria-describedby="entryId(index)"
          :aria-pressed="pinned === index"
          @mouseenter="active = index"
          @mouseleave="active = null"
          @focus="active = index"
          @blur="active = null"
          @click="toggle(index)"
        >
          {{ index + 1 }}
        </button>
      </div>

      <p class="caption">
        <template v-if="caption">{{ caption }} </template>
        <a :href="imageUrl" target="_blank" rel="noreferrer">{{ t(fullSize) }}</a>
      </p>

      <ol class="legend">
        <li
          v-for="(item, index) in items"
          :id="entryId(index)"
          :key="index"
          class="entry"
          :class="{ active: shown === index }"
          tabindex="0"
          @mouseenter="active = index"
          @mouseleave="active = null"
          @focus="active = index"
          @blur="active = null"
        >
          <span class="number" aria-hidden="true">{{ index + 1 }}</span>
          <span class="body">
            <strong class="label">{{ item.label }}</strong>
            <!-- eslint-disable-next-line vue/no-v-html -- escaped by format() -->
            <span class="text" v-html="format(item.text)" />
          </span>
        </li>
      </ol>
    </div>
  </figure>
</template>

<style scoped>
.annotated-screen {
  container-type: inline-size;
  margin: 24px 0;
}

.layout {
  display: grid;
  gap: 16px;
}

.stage {
  position: relative;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  overflow: hidden;
  background: var(--vp-c-bg-alt);
  line-height: 0;
}

.stage img {
  display: block;
  width: 100%;
  height: auto;
  transition: filter 0.2s;
}

.marker {
  position: absolute;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  margin: -11px 0 0 -11px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: var(--vp-c-brand-1);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 1px 4px rgb(0 0 0 / 55%);
  cursor: pointer;
  transition:
    transform 0.15s,
    opacity 0.15s,
    background-color 0.15s;
}

/* The brand blue is light in dark mode, so the number needs dark text there */
.dark .marker {
  color: #0a1521;
}

.has-active .marker:not(.active) {
  opacity: 0.45;
}

.marker.active {
  z-index: 2;
  transform: scale(1.3);
  background: var(--vp-c-warning-1);
  color: var(--vp-c-bg);
  opacity: 1;
}

.marker:focus-visible {
  outline: 3px solid var(--vp-c-text-1);
  outline-offset: 2px;
}

.caption {
  margin: -8px 0 0;
  color: var(--vp-c-text-2);
  font-size: 13px;
  line-height: 1.5;
}

.legend {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.vp-doc .legend > li + li {
  margin-top: 0;
}

.entry {
  display: flex;
  gap: 10px;
  padding: 8px 10px;
  border-left: 3px solid transparent;
  border-radius: 6px;
  font-size: 14px;
  line-height: 1.5;
  transition: background-color 0.15s;
}

.entry.active {
  border-left-color: var(--vp-c-warning-1);
  background: var(--vp-c-bg-soft);
}

.entry:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -2px;
}

.number {
  flex: none;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  margin-top: 1px;
  border-radius: 50%;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.entry.active .number {
  background: var(--vp-c-warning-1);
  color: var(--vp-c-bg);
}

.body {
  min-width: 0;
}

.label {
  display: block;
  color: var(--vp-c-text-1);
}

.text {
  color: var(--vp-c-text-2);
}

.text :deep(strong) {
  color: var(--vp-c-text-1);
}

/* Small screens: smaller markers, so they cover less of a small picture */
@container (max-width: 520px) {
  .marker {
    width: 18px;
    height: 18px;
    margin: -9px 0 0 -9px;
    border-width: 1.5px;
    font-size: 10px;
  }
}

@container (min-width: 640px) {
  .legend {
    grid-template-columns: 1fr 1fr;
    column-gap: 12px;
  }
}

/* Room for both: the legend goes beside the picture */
@container (min-width: 1100px) {
  .layout {
    grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
    align-items: start;
  }

  .caption {
    grid-column: 1;
    margin-top: 0;
  }

  .legend {
    grid-column: 2;
    grid-row: 1 / span 2;
    grid-template-columns: 1fr;
    max-height: 100%;
  }
}
</style>
