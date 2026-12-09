# Loading pictures for the landing page

While the 3D model loads, the landing page shows a picture of it. For the swap to be seamless the
picture has to be the same machine, from the same camera, at the same size. This page renders it
with the real scene and crops it to the machine.

1. `cd docs && pnpm poster`, and open the address it prints.
2. Save `machine-wide.webp` and `machine-narrow.webp` to `docs/public/`.
3. Paste the two size lines into `POSTERS` in `docs/.vitepress/theme/machine/poster.ts`.

Do it again whenever the model, the first camera shot (`SHOTS[0]` in `scene.ts`) or `fit` changes.
