<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Framing, MachineScene } from './machine/scene'
import { MACHINE_WIDTH, placePoster } from './machine/poster'

const text = {
  es: {
    steps: [
      {
        title: 'El frasco sube',
        text: 'Un elevador sube el frasco vacío hasta que cierra contra el molinillo.'
      },
      {
        title: 'La rueda suelta una pastilla',
        text: 'La rueda tiene 21 compartimentos. Gira uno, y una sola pastilla cae por el orificio de abajo.'
      },
      {
        title: 'La balanza la pesa',
        text: 'La pastilla cae sobre un platito sostenido por una celda de carga. La máquina espera a que la lectura se estabilice.'
      },
      {
        title: 'Un empuje la manda al frasco',
        text: 'Un solenoide barre la pastilla fuera del plato. Recorre la canaleta, baja por el tubo y entra en el frasco.'
      },
      {
        title: 'Sigue el resto del lote',
        text: 'Girar, pesar, empujar. Los mismos tres movimientos se repiten, una pastilla por vez, hasta completar el lote.'
      },
      {
        title: 'El molinillo arranca',
        text: 'La cuchilla convierte todo el lote en polvo. Solo puede arrancar con el frasco arriba.'
      },
      {
        title: 'El frasco baja y recibe su tapa',
        text: 'El elevador baja el frasco. Un segundo solenoide empuja una tapa desde la pila, y el lote queda listo para retirar.'
      }
    ],
    heading: 'Una pastilla por vez',
    intro:
      'Lotech es una máquina que dosifica pastillas, pesa cada una, muele el lote y tapa el frasco. Al bajar por la página se ve su interior y el recorrido de un lote.',
    openSimulator: 'Abrir el simulador',
    readDocs: 'Documentación',
    scrollHint: 'Bajar para ver por dentro',
    builtBy: 'Máquina diseñada y construida por',
    caseNote: 'La carcasa está dibujada a partir de una foto de la real.',
    tryTitle: 'Ahora, a probarla',
    tryText:
      'El simulador es la app de control real, conectada a una máquina simulada. Se puede correr un lote, trabar el elevador o presionar el botón de emergencia.',
    docsLink: '/guide/getting-started'
  },
  en: {
    steps: [
      {
        title: 'The jar goes up',
        text: 'An elevator lifts the empty jar until it closes against the grinder.'
      },
      {
        title: 'The wheel drops a pill',
        text: 'The wheel has 21 slots. It turns by one, and a single pill falls through the hole underneath.'
      },
      {
        title: 'The scale weighs it',
        text: 'The pill lands on a small plate held by a load cell. The machine waits for the reading to settle.'
      },
      {
        title: 'A push sends it to the jar',
        text: 'A solenoid sweeps the pill off the plate. It goes along the chute, down the pipe and into the jar.'
      },
      {
        title: 'The rest of the batch follows',
        text: 'Turn, weigh, push. The same three moves repeat, one pill at a time, until the batch is complete.'
      },
      {
        title: 'The grinder runs',
        text: 'The blade turns the whole batch into powder. It can only start while the jar is at the top.'
      },
      {
        title: 'The jar comes down and gets its lid',
        text: 'The elevator lowers the jar. A second solenoid pushes a lid across from the stack, and the batch is ready to take.'
      }
    ],
    heading: 'One pill at a time',
    intro:
      'Lotech is a machine that doses pills, weighs each one, grinds the batch and caps the jar. Scroll to look inside and follow a batch through it.',
    openSimulator: 'Open the simulator',
    readDocs: 'Read the docs',
    scrollHint: 'Scroll to look inside',
    builtBy: 'Machine designed and built by',
    caseNote: 'The case is drawn from a photo of the real one.',
    tryTitle: 'Now run it yourself',
    tryText:
      'The simulator is the real control app, connected to a simulated machine. Run a batch, jam the elevator or press the emergency stop. The app is in Spanish.',
    docsLink: '/en/guide/getting-started'
  }
}

const { lang } = useData()
const t = computed(() => (lang.value.startsWith('en') ? text.en : text.es))

const story = ref<HTMLElement>()
const stage = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const isReady = ref(false)
/** Where the loading picture goes, worked out like the camera in scene.ts */
const poster = ref<{ src: string; style: Record<string, string> }>()
const glow = ref<Record<string, string>>({})
const hasScrolled = ref(false)

/**
 * On a wide screen the machine goes in the space right of the text, and stands further back
 * if it would not fit there. On a narrow one it goes under the text.
 */
const framingFor = (width: number, height: number): Framing => {
  if (width < 960) return { intro: [0, 0.24], steps: [0, -0.13] }
  const textEnd = Math.max(24, (width - 1152) / 2) + 460 + 32
  const room = width - textEnd - 24
  const zoom = Math.max(1, (MACHINE_WIDTH * height) / room)
  return {
    intro: [(textEnd + room / 2) / width - 0.5, 0.02],
    steps: [0.19, 0.02],
    zoom
  }
}

const placeLoadingPicture = (): void => {
  const { clientWidth: width, clientHeight: height } = stage.value!
  const framing = framingFor(width, height)
  const offset = framing.intro
  glow.value = {
    '--glow-x': `${(0.5 + offset[0]) * 100}%`,
    '--glow-y': `${(0.5 + offset[1]) * 100}%`
  }
  const place = placePoster(width, height, offset, framing.zoom)
  poster.value = {
    src: withBase(place.poster.src),
    style: {
      left: `${place.left}px`,
      top: `${place.top}px`,
      width: `${place.width}px`,
      height: `${place.height}px`
    }
  }
}

const scrollOn = (): void => {
  window.scrollBy({ top: window.innerHeight * 0.9, behavior: 'smooth' })
}

let cleanUp: (() => void) | undefined
let isGone = false

onMounted(async () => {
  // The picture is of the first shot, so it only makes sense at the top of the page
  if (window.scrollY < window.innerHeight / 2) placeLoadingPicture()
  const placing = new ResizeObserver(() => poster.value && placeLoadingPicture())
  placing.observe(stage.value!)

  const noticeScroll = (): void => {
    hasScrolled.value = window.scrollY > 40
  }
  window.addEventListener('scroll', noticeScroll, { passive: true })
  noticeScroll()
  cleanUp = () => {
    placing.disconnect()
    window.removeEventListener('scroll', noticeScroll)
  }

  let scene: MachineScene
  try {
    const { createMachineScene } = await import('./machine/scene')
    if (isGone) return
    scene = await createMachineScene(canvas.value!)
  } catch (error) {
    // The picture stays in its place, and the text tells the whole story without it
    console.warn('The 3D machine could not be shown.', error)
    return
  }
  if (isGone) return scene.dispose()

  const sections = [...story.value!.querySelectorAll<HTMLElement>('[data-beat]')]
  const stillness = window.matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  let last = 0
  let shown = -1
  // The sway starts from still, so the first frame matches the loading picture
  let start = -1

  /** Which moment is in the middle of the screen: 2.5 is halfway from the third to the fourth */
  const readScroll = (): number => {
    const middle = window.innerHeight / 2
    const centres = sections.map((section) => {
      const { top, height } = section.getBoundingClientRect()
      return top + height / 2
    })
    const next = centres.findIndex((centre) => centre > middle)
    if (next === 0) return 0
    // After the last one, finish its action while it scrolls away
    if (next === -1) {
      return centres.length - 1 + Math.min((middle - centres[centres.length - 1]) / middle, 0.4)
    }
    return next - 1 + (middle - centres[next - 1]) / (centres[next] - centres[next - 1])
  }

  const draw = (now: number): void => {
    frame = requestAnimationFrame(draw)
    const seconds = Math.min((now - last) / 1000, 0.1)
    last = now
    const wanted = readScroll()

    if (stillness.matches) {
      // One still picture per step, with its action done
      const still = Math.round(wanted) + 0.3
      if (still === shown) return
      shown = still
      scene.render(shown, 0)
      return
    }
    shown = shown < 0 ? wanted : wanted + (shown - wanted) * Math.exp(-7 * seconds)
    if (start < 0) start = now
    const sway = 5 * Math.sin((now - start) / 3800) * (shown < 0.5 ? 1.6 : 0.6)
    scene.render(shown, sway)
  }

  const resize = (): void => {
    const { clientWidth: width, clientHeight: height } = stage.value!
    scene.resize(width, height, framingFor(width, height))
    if (shown >= 0) scene.render(shown, 0)
  }
  const resizes = new ResizeObserver(resize)
  resizes.observe(stage.value!)
  resize()

  // Nothing is drawn while the machine is off the screen
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame)
    if (!entry.isIntersecting) return
    last = performance.now()
    frame = requestAnimationFrame(draw)
  })
  visibility.observe(stage.value!)

  const stopPlacing = cleanUp
  cleanUp = () => {
    stopPlacing?.()
    cancelAnimationFrame(frame)
    resizes.disconnect()
    visibility.disconnect()
    scene.dispose()
  }
  scene.render(Math.max(readScroll(), 0), 0)
  isReady.value = true
})

onBeforeUnmount(() => {
  isGone = true
  cleanUp?.()
})
</script>

<template>
  <div ref="story" class="story">
    <div class="track" aria-hidden="true">
      <div ref="stage" class="stage" :class="{ ready: isReady }" :style="glow">
        <img v-if="poster" class="poster" :src="poster.src" :style="poster.style" alt="" />
        <canvas ref="canvas" />
      </div>
    </div>

    <header class="intro" data-beat>
      <div class="intro-text">
        <h1>{{ t.heading }}</h1>
        <p>{{ t.intro }}</p>
        <div class="actions">
          <a class="button main" :href="withBase('/simulator/')" target="_self">{{
            t.openSimulator
          }}</a>
          <a class="button" :href="withBase(t.docsLink)">{{ t.readDocs }}</a>
        </div>
        <button
          class="scroll-hint"
          :class="{ gone: hasScrolled }"
          type="button"
          :tabindex="hasScrolled ? -1 : 0"
          @click="scrollOn"
        >
          <span>{{ t.scrollHint }}</span>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path
              d="M6 9l6 6 6-6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <p class="credit credit-top">
          {{ t.builtBy }}
          <a href="https://www.instagram.com/lotec.t4/" target="_blank" rel="noreferrer">Lotec</a>.
          <br />
          {{ t.caseNote }}
        </p>
      </div>
    </header>

    <ol>
      <li v-for="(step, index) in t.steps" :key="step.title" data-beat>
        <div class="step-text">
          <h2>
            <span class="number">{{ index + 1 }}</span>{{ step.title }}
          </h2>
          <p>{{ step.text }}</p>
        </div>
      </li>
    </ol>

    <!-- On phones the machine fills the lower half of the first screen, so the credit
         waits until the story is over instead of sitting on top of it -->
    <p class="credit credit-end">
      {{ t.builtBy }}
      <a href="https://www.instagram.com/lotec.t4/" target="_blank" rel="noreferrer">Lotec</a>.
      <br />
      {{ t.caseNote }}
    </p>
  </div>

  <section class="try" aria-labelledby="try-title">
    <div>
      <h2 id="try-title">{{ t.tryTitle }}</h2>
      <p>{{ t.tryText }}</p>
      <a class="button main" :href="withBase('/simulator/')" target="_self">{{
        t.openSimulator
      }}</a>
    </div>
    <a :href="withBase('/simulator/')" target="_self" tabindex="-1" aria-hidden="true">
      <img :src="withBase('/simulator.png')" alt="" width="1440" height="810" loading="lazy" />
    </a>
  </section>
</template>

<style scoped>
.story {
  --edge: max(24px, calc((100vw - 1152px) / 2));
  position: relative;
  margin-top: calc(var(--vp-nav-height) * -1);
}

.track {
  position: absolute;
  inset: 0;
}

.stage {
  /* Until the 3D scene draws its own, and wherever it cannot */
  /* The same light as backdrop.ts, centred on the machine: exp(-3.2 r²), r in screen heights */
  background:
    linear-gradient(
      var(--lotec-space) 0%,
      rgb(10 21 33 / 86%) 10%,
      rgb(10 21 33 / 54%) 20%,
      rgb(10 21 33 / 20%) 30%,
      transparent 42% 58%,
      rgb(10 21 33 / 20%) 70%,
      rgb(10 21 33 / 54%) 80%,
      rgb(10 21 33 / 86%) 90%,
      var(--lotec-space) 100%
    ),
    radial-gradient(
    circle at var(--glow-x, 70%) var(--glow-y, 52%),
    rgb(47 130 185 / 32%) 0,
    rgb(47 130 185 / 25%) 28lvh,
    rgb(47 130 185 / 12%) 56lvh,
    rgb(47 130 185 / 3%) 85lvh,
    transparent 110lvh
  );
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100lvh;
  overflow: hidden;
}

.stage canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transition: opacity 0.6s;
}

/* Placed by placePoster() exactly where the model will appear, so the swap does not move */
.stage .poster {
  position: absolute;
  max-width: none;
  transition: opacity 0.6s;
}

.stage canvas,
.stage.ready .poster {
  opacity: 0;
}

.stage.ready canvas {
  opacity: 1;
}

/* Keeps the text readable when the machine reaches under it */
.stage::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--lotec-space) 88%, transparent) calc(var(--edge) + 180px),
    transparent calc(var(--edge) + 440px)
  );
}

/* Tells newcomers the page goes on, and leaves as soon as they scroll */
.scroll-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 22px;
  padding: 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  transition: opacity 0.4s, visibility 0.4s;
}

.scroll-hint:hover {
  color: var(--vp-c-text-1);
}

.scroll-hint svg {
  animation: nudge 1.8s ease-in-out infinite;
}

.scroll-hint.gone {
  opacity: 0;
  visibility: hidden;
}

@keyframes nudge {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(5px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .scroll-hint svg {
    animation: none;
  }
}

/* The machine sinks into the dark at the end, instead of being cut off */
.story::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 55vh;
  background: linear-gradient(to bottom, transparent, var(--lotec-space) 92%);
  pointer-events: none;
}

.intro,
li {
  position: relative;
  display: flex;
  align-items: center;
  padding: 0 var(--edge);
}

.intro {
  min-height: 100vh;
  min-height: 100svh;
}

ol {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  min-height: 125vh;
}

.intro-text {
  max-width: 460px;
}

.step-text {
  max-width: 360px;
}

h1 {
  font-size: clamp(44px, 6vw, 76px);
  line-height: 1.02;
  font-weight: 700;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

h2 {
  font-size: clamp(26px, 2.8vw, 36px);
  line-height: 1.15;
  font-weight: 650;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.number {
  display: block;
  margin-bottom: 8px;
  color: var(--vp-c-brand-1);
}

p {
  margin-top: 16px;
  font-size: 18px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.button {
  display: inline-flex;
  align-items: center;
  min-height: 46px;
  padding: 0 22px;
  border-radius: 23px;
  font-weight: 600;
  color: var(--vp-c-text-1);
  background: #22343f;
}

.button.main {
  color: #fff;
  background: #0970b3;
}

.button:hover {
  filter: brightness(1.08);
}

.credit {
  margin-top: 24px;
  font-size: 15px;
}

.credit-end {
  display: none;
}

.credit a {
  font-weight: 600;
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.try {
  display: grid;
  grid-template-columns: minmax(0, 360px) minmax(0, 1fr);
  align-items: center;
  gap: 64px;
  max-width: 1152px;
  margin: 0 auto;
  padding: 112px 0;
}

.try .button {
  margin-top: 24px;
}

.try img {
  height: auto;
  border-radius: 10px;
  box-shadow: 0 0 120px rgb(47 130 185 / 22%);
}

@media (max-width: 1200px) {
  .try {
    padding-right: 24px;
    padding-left: 24px;
  }
}

@media (max-width: 959px) {
  .intro {
    align-items: flex-start;
    padding-top: calc(var(--vp-nav-height) + 28px);
  }

  .intro p {
    margin-top: 12px;
    font-size: 17px;
    line-height: 1.5;
  }

  .actions {
    margin-top: 20px;
  }

  .credit-top {
    display: none;
  }

  .credit-end {
    display: block;
    position: relative;
    z-index: 1;
    margin: 0 !important;
    padding: 48px 24px 0;
    font-size: 15px !important;
    text-align: center;
  }

  .stage::after {
    display: none;
  }

  /* Both buttons on one row, so the second one never lands on the machine */
  .actions {
    flex-wrap: nowrap;
    gap: 10px;
  }

  .actions .button {
    padding: 0 16px;
    font-size: 15px;
    white-space: nowrap;
  }


  li {
    align-items: center;
  }

  /* Under the machine, not over it */
  .step-text {
    position: relative;
    top: 27vh;
    max-width: 520px;
    margin: 0 auto;
    padding: 20px 22px;
    border-radius: 14px;
    background: rgb(13 26 38 / 92%);
  }

  .step-text p {
    margin-top: 8px;
    font-size: 17px;
    line-height: 1.5;
  }

  .number {
    display: inline;
    margin: 0 10px 0 0;
  }

  h2 {
    font-size: 23px;
  }

  .try {
    grid-template-columns: minmax(0, 1fr);
    gap: 36px;
    padding-top: 72px;
    padding-bottom: 72px;
  }
}
</style>
