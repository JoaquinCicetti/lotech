<script setup lang="ts">
import { withBase } from 'vitepress'
</script>

<template>
  <section class="made-by" aria-labelledby="made-by-title">
    <div class="made-by-content">
      <img :src="withBase('/logo.svg')" alt="Lotec logo" width="300" height="183" />
      <div>
        <h2 id="made-by-title">The machine is the work of Lotec</h2>
        <p>
          Lotec designed and built all the hardware: the wheel that releases one pill at a time, the
          scale, the grinder, the elevator and the capper. They did it with great care and
          professionalism, and it was a joy to work on.
        </p>
        <p>
          The app and this site are here to show what they made. Please respect their intellectual
          property: the machine design, the 3D model, the workflow diagram and the logo belong to
          Lotec, so ask them before you copy, build or sell anything based on them.
        </p>
        <a href="https://www.instagram.com/lotec.t4/" target="_blank" rel="noreferrer">
          See Lotec on Instagram, @lotec.t4
        </a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.made-by {
  padding: 0 24px 64px;
}

.made-by-content {
  display: flex;
  align-items: center;
  gap: 56px;
  max-width: 1152px;
  margin: 0 auto;
  padding-top: 48px;
  border-top: 1px solid var(--vp-c-divider);
}

img {
  flex-shrink: 0;
}

h2 {
  font-size: 28px;
  line-height: 36px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

p {
  max-width: 62ch;
  margin-top: 12px;
  font-size: 17px;
  line-height: 28px;
  color: var(--vp-c-text-2);
}

a {
  display: inline-block;
  margin-top: 16px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 4px;
}

a:hover {
  color: var(--vp-c-brand-2);
}

@media (min-width: 640px) {
  .made-by {
    padding: 0 48px 64px;
  }
}

@media (min-width: 960px) {
  .made-by {
    padding: 0 64px 72px;
  }
}

@media (max-width: 767px) {
  .made-by-content {
    flex-direction: column;
    align-items: flex-start;
    gap: 24px;
  }

  img {
    width: 220px;
    height: auto;
  }
}
</style>
