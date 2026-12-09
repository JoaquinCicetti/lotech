# ADR-005: Vue para la documentación, React para la app

**Estado:** aceptada.

## Contexto

La app y el simulador están escritos en React. El sitio de documentación está hecho con [VitePress](https://vitepress.dev/), que está construido sobre Vue. El sitio necesita más piezas interactivas: dibujos de las placas que se puedan recorrer con el mouse, un explorador del ciclo y un recorrido por la pantalla de la app.

Había tres caminos:

1. **Pasar el sitio a una herramienta de React**, como Docusaurus. Un solo framework en todo el proyecto, pero hay que reescribir la configuración y la portada en 3D.
2. **Seguir con VitePress y cargar componentes de React adentro.** Hay poco que mover, pero cada página cargaría dos frameworks, unidos con código de pegamento.
3. **Seguir con VitePress y escribir las piezas nuevas en Vue.**

## Decisión

La opción 3. El sitio se escribe en Vue y la app sigue en React. Es a propósito: para aprender Vue en un proyecto real sin poner en riesgo la máquina.

- **El sitio es un lugar seguro para aprender.** Un error en el sitio rompe una página, no un lote. La app controla una máquina con un molinillo, así que sigue con el framework que mejor conocemos.
- **VitePress es Vue por dentro.** El layout, los slots y el tema son Vue, así que escribir componentes en Vue es trabajar con la herramienta y no en contra de ella.
- **Las dos mitades solo comparten TypeScript común.** La escena 3D (`docs/.vitepress/theme/machine/scene.ts`) y la geometría de la tapa que viene de la app no usan ningún framework. Todo lo que necesiten los dos lados tiene que seguir así.

## React y Vue lado a lado

Son las mismas ideas con otros nombres. Los ejemplos de React salen de `app/src/renderer/src/components/HoldButton.tsx`, y los de Vue de `docs/.vitepress/theme/MachineStory.vue`.

| Idea | React (la app) | Vue (la documentación) |
| --- | --- | --- |
| Un componente | Una función que devuelve JSX | Un archivo `.vue` con `<script setup>`, `<template>` y `<style scoped>` |
| Estado que vuelve a dibujar | `const [isHeld, setIsHeld] = useState(false)`, y después `setIsHeld(true)` | `const isReady = ref(false)`, y después `isReady.value = true`. Dentro de `<template>` se escribe solo `isReady`. |
| Un valor calculado a partir de otros | `useMemo(() => …, [deps])` | `computed(() => …)`. Vue registra lo que lee, así que no hay lista de dependencias. |
| Ejecutar algo cuando cambia un valor | `useEffect(() => …, [disabled])` | `watch(disabled, () => …)`, o `watchEffect` |
| Al montar, y limpiar al final | `useEffect(() => { …; return limpiar }, [])` | `onMounted(…)` y `onBeforeUnmount(…)` |
| Referencia a un elemento | `const el = useRef<HTMLElement>(null)`, y después `ref={el}` | `const stage = ref<HTMLElement>()`, y después `ref="stage"` |
| Entradas | Props de la función: `(props) => …` | `defineProps<{ … }>()` |
| Avisarle al padre | Una función como prop: `onPress` | `defineEmits`, y después `emit('press')`. El padre escucha con `@press`. |
| Listas | `items.map((item) => <li key={…}>…</li>)` | `<li v-for="item in items" :key="…">` |
| Mostrar si se cumple algo | `{isOpen && <Panel />}` | `<Panel v-if="isOpen" />` |
| Atributo dinámico | `className={…}` | `:class="…"`. Los `:` indican que el valor es JavaScript. |
| Eventos | `onClick={…}` | `@click="…"` |
| Contenido hijo | `children` | `<slot />`, y slots con nombre para varios lugares |
| Estilos | Clases de Tailwind, en esta app | `<style scoped>`: el CSS se aplica solo a este componente |

### La diferencia más grande

En React, un componente es una función que **se vuelve a ejecutar** en cada cambio, y por eso hacen falta las listas de dependencias y `useCallback`. En Vue, `<script setup>` **se ejecuta una sola vez**. Después Vue registra qué `ref` lee cada parte del template y vuelve a dibujar solo esas partes. Por eso `MachineStory.vue` puede guardar variables `let` comunes para el bucle de animación: nada se vuelve a ejecutar y las reinicia.

## Cómo agregar una pieza interactiva al sitio

1. Crear `docs/.vitepress/theme/components/MiPieza.vue`.
2. Usarla desde una página Markdown:

   ```md
   <script setup>
   import MiPieza from '@theme/components/MiPieza.vue'
   </script>

   <MiPieza />
   ```

3. Usar las variables de color de VitePress, como `var(--vp-c-brand-1)` y `var(--vp-c-text-2)`, para que funcione en modo claro y oscuro.
4. Todo lo que use `window` o `document` va dentro de `onMounted`, porque el sitio también se genera en el servidor al compilarlo.
5. Los textos van en pares, con los dos idiomas juntos, y se leen con `t()` de `theme/i18n.ts`:

   ```ts
   import { useLocalize, type Localized } from '../../i18n'

   const text = {
     close: { es: 'Cerrar', en: 'Close' }
   } satisfies Record<string, Localized>

   const t = useLocalize() // en el template: {{ t(text.close) }}
   ```

   Si falta una traducción, `pnpm typecheck` falla. Los datos compartidos, como `wiring.ts` o `cycle.ts`, usan el mismo tipo `Localized`. No hace falta pasar el idioma como prop: `t()` lo toma de la página.
6. Cada página existe en `docs/<ruta>.md` y en `docs/en/<ruta>.md`. `pnpm check:i18n` falla si falta una de las dos.

## Consecuencias

- Quien contribuya tiene que saber un poco de los dos. La tabla de arriba es el punto de partida.
- No se puede copiar código entre la app y el sitio sin reescribirlo. La lógica que necesiten los dos va en archivos `.ts` comunes.
- Si aprender Vue deja de ser un objetivo, las opciones 1 y 2 siguen abiertas. Las páginas son Markdown y se mueven fácilmente.
