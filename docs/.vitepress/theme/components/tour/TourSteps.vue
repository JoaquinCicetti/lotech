<script setup lang="ts">
// Several annotated screens behind tabs, for a sequence such as the states of one batch.
import { nextTick, ref, useId } from 'vue'
import AnnotatedScreen, { type ScreenItem } from './AnnotatedScreen.vue'

export interface TourScreen {
  /** Tab text */
  title: string
  src: string
  alt: string
  items: ScreenItem[]
  caption?: string
}

const props = defineProps<{
  screens: TourScreen[]
  /** Name of the tab list, for screen readers */
  label: string
}>()

const id = useId()
const current = ref(0)
const tabs = ref<HTMLButtonElement[]>([])

/** Arrow keys move between tabs, as in any tab list */
const onKey = async (event: KeyboardEvent): Promise<void> => {
  const last = props.screens.length - 1
  const moves: Record<string, number> = {
    ArrowRight: current.value === last ? 0 : current.value + 1,
    ArrowLeft: current.value === 0 ? last : current.value - 1,
    Home: 0,
    End: last
  }
  if (!(event.key in moves)) return
  event.preventDefault()
  current.value = moves[event.key]
  await nextTick()
  tabs.value[current.value]?.focus()
}
</script>

<template>
  <div class="tour-steps">
    <div role="tablist" :aria-label="label" class="tabs" @keydown="onKey">
      <button
        v-for="(screen, index) in screens"
        :id="`${id}-tab-${index}`"
        :key="screen.src"
        ref="tabs"
        type="button"
        role="tab"
        class="tab"
        :aria-selected="current === index"
        :aria-controls="`${id}-panel`"
        :tabindex="current === index ? 0 : -1"
        @click="current = index"
      >
        <span class="step" aria-hidden="true">{{ index + 1 }}</span>
        {{ screen.title }}
      </button>
    </div>
    <div
      :id="`${id}-panel`"
      role="tabpanel"
      :aria-labelledby="`${id}-tab-${current}`"
      class="panel"
    >
      <AnnotatedScreen
        :key="current"
        :src="screens[current].src"
        :alt="screens[current].alt"
        :items="screens[current].items"
        :caption="screens[current].caption"
      />
    </div>
  </div>
</template>

<style scoped>
.tour-steps {
  margin: 24px 0;
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  color: var(--vp-c-text-2);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  cursor: pointer;
  transition:
    background-color 0.15s,
    color 0.15s,
    border-color 0.15s;
}

.tab:hover {
  color: var(--vp-c-text-1);
  border-color: var(--vp-c-brand-1);
}

.tab[aria-selected='true'] {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.tab:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.step {
  font-variant-numeric: tabular-nums;
  opacity: 0.7;
}

.panel :deep(.annotated-screen) {
  margin-top: 16px;
}
</style>
