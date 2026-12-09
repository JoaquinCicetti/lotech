# ADR-005: Vue for the docs, React for the app

**Status:** accepted.

## Context

The app and the simulator are written in React. The docs site is built with [VitePress](https://vitepress.dev/), which is built on Vue. The site needs more interactive pieces: board drawings you can hover, a cycle explorer and a tour of the app's screen.

There were three ways to do it:

1. **Move the site to a React tool** such as Docusaurus. One framework everywhere, but it means rewriting the config and the 3D landing page.
2. **Keep VitePress and load React components into it.** Little to move, but every page would load two frameworks, joined by glue code.
3. **Keep VitePress and write the new pieces in Vue.**

## Decision

Option 3. The site is written in Vue and the app stays in React. We do it on purpose, to learn Vue on a real project without putting the machine at risk.

- **The site is a safe place to learn.** A mistake on the site breaks a page, not a batch. The app controls a machine with a grinder, so it stays on the framework we know best.
- **VitePress is Vue at its core.** Its layout, slots and theme are all Vue, so writing components in Vue means working with the tool, not around it.
- **The two halves only share plain TypeScript.** The 3D scene (`docs/.vitepress/theme/machine/scene.ts`) and the cover geometry from the app use neither framework. Anything both sides need must stay that way.

## React and Vue side by side

The same ideas, with different names. The React examples come from `app/src/renderer/src/components/HoldButton.tsx`, and the Vue ones from `docs/.vitepress/theme/MachineStory.vue`.

| Idea | React (the app) | Vue (the docs) |
| --- | --- | --- |
| A component | A function that returns JSX | A `.vue` file with `<script setup>`, `<template>` and `<style scoped>` |
| State that redraws | `const [isHeld, setIsHeld] = useState(false)`, then `setIsHeld(true)` | `const isReady = ref(false)`, then `isReady.value = true`. Inside `<template>` you write just `isReady`. |
| A value worked out from others | `useMemo(() => …, [deps])` | `computed(() => …)`. Vue tracks what it reads, so there is no dependency list. |
| Run code when something changes | `useEffect(() => …, [disabled])` | `watch(disabled, () => …)`, or `watchEffect` |
| Run on mount, clean up after | `useEffect(() => { …; return cleanUp }, [])` | `onMounted(…)` and `onBeforeUnmount(…)` |
| A reference to an element | `const el = useRef<HTMLElement>(null)`, then `ref={el}` | `const stage = ref<HTMLElement>()`, then `ref="stage"` |
| Inputs | Props on the function: `(props) => …` | `defineProps<{ … }>()` |
| Telling the parent | Pass a function prop: `onPress` | `defineEmits`, then `emit('press')`. The parent listens with `@press`. |
| Lists | `items.map((item) => <li key={…}>…</li>)` | `<li v-for="item in items" :key="…">` |
| Show if | `{isOpen && <Panel />}` | `<Panel v-if="isOpen" />` |
| Bind an attribute | `className={…}` | `:class="…"`. The `:` means "this is JavaScript". |
| Events | `onClick={…}` | `@click="…"` |
| Children | `children` | `<slot />`, and named slots for several places |
| Styles | Tailwind classes, in this app | `<style scoped>`: the CSS applies only to this component |

### The biggest difference

In React a component is a function that **runs again** on every change, which is why it needs dependency lists and `useCallback`. In Vue `<script setup>` **runs once**. Afterwards Vue watches which `ref`s each part of the template reads, and redraws only those parts. That is why `MachineStory.vue` can keep plain `let` variables for the animation loop: nothing runs again and resets them.

## How to add an interactive piece to the site

1. Create `docs/.vitepress/theme/components/MyThing.vue`.
2. Use it from a Markdown page:

   ```md
   <script setup>
   import MyThing from '@theme/components/MyThing.vue'
   </script>

   <MyThing />
   ```

3. Use VitePress colour variables such as `var(--vp-c-brand-1)` and `var(--vp-c-text-2)`, so it works in light and dark mode.
4. Anything that touches `window` or `document` goes in `onMounted`, because the site is also rendered on the server at build time.
5. Text goes in pairs, both languages side by side, and is read with `t()` from `theme/i18n.ts`:

   ```ts
   import { useLocalize, type Localized } from '../../i18n'

   const text = {
     close: { es: 'Cerrar', en: 'Close' }
   } satisfies Record<string, Localized>

   const t = useLocalize() // in the template: {{ t(text.close) }}
   ```

   A missing translation fails `pnpm typecheck`. Shared data such as `wiring.ts` or `cycle.ts` uses the same `Localized` type. There is no need to pass the language as a prop: `t()` takes it from the page.
6. Every page exists at `docs/<path>.md` and `docs/en/<path>.md`. `pnpm check:i18n` fails if one is missing.

## Consequences

- Contributors need to know a little of both. The table above is the starting point.
- Code cannot be copied between the app and the site without rewriting it. Keep logic that both need in plain `.ts` files.
- If learning Vue stops being a goal, option 1 or 2 is still open. The pages are Markdown and move easily.
