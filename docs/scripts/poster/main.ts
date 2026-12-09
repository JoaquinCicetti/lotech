// Renders the machine the way the landing page first shows it, without the space around it,
// so the picture shown while the model loads is the same machine at the same angle.
// Run `pnpm poster` in docs/, then save the files it offers (see docs/scripts/poster/README.md).
import { createMachineScene } from '../../.vitepress/theme/machine/scene'
import type { PosterSize } from '../../.vitepress/theme/machine/poster'

/** One wide and one narrow screen. Narrow screens stand further back, see `fit` in scene.ts. */
const SIZES = [
  { name: 'wide', width: 1440, height: 900 },
  { name: 'narrow', width: 390, height: 844 }
]

async function render(width: number, height: number): Promise<{ url: string; size: PosterSize }> {
  const canvas = document.createElement('canvas')
  canvas.style.cssText = `width:${width}px;height:${height}px;position:fixed;left:-99999px`
  document.body.append(canvas)
  const scene = await createMachineScene(canvas, { backdrop: false, preserveDrawingBuffer: true })
  // No offset: the target point stays in the middle of the picture
  scene.resize(width, height, { intro: [0, 0], steps: [0, 0] })
  scene.render(0, 0)

  // Crop to the machine, keeping track of where the middle went
  const full = document.createElement('canvas')
  full.width = canvas.width
  full.height = canvas.height
  const context = full.getContext('2d')!
  context.drawImage(canvas, 0, 0)
  const { data } = context.getImageData(0, 0, full.width, full.height)
  let left = full.width
  let top = full.height
  let right = 0
  let bottom = 0
  for (let y = 0; y < full.height; y++) {
    for (let x = 0; x < full.width; x++) {
      if (data[(y * full.width + x) * 4 + 3] < 4) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  }
  const pad = 4
  left = Math.max(0, left - pad)
  top = Math.max(0, top - pad)
  right = Math.min(full.width - 1, right + pad)
  bottom = Math.min(full.height - 1, bottom + pad)

  const crop = document.createElement('canvas')
  crop.width = right - left + 1
  crop.height = bottom - top + 1
  crop.getContext('2d')!.drawImage(full, -left, -top)
  scene.dispose()
  canvas.remove()

  const ratio = full.width / width
  const fit = Math.max(1, 1.15 / (width / height))
  return {
    url: crop.toDataURL('image/webp', 0.9),
    size: {
      // Machine pixels per CSS pixel of screen height, once divided by `fit`
      scale: ratio * (height / fit),
      centreX: full.width / 2 - left,
      centreY: full.height / 2 - top,
      width: crop.width,
      height: crop.height
    }
  }
}

const results: Record<string, { url: string; size: PosterSize }> = {}
for (const { name, width, height } of SIZES) results[name] = await render(width, height)
;(window as unknown as { posters: typeof results }).posters = results

const status = document.getElementById('status')!
status.textContent = 'Done. Save each picture to docs/public/, and paste the sizes into poster.ts.'
for (const [name, { url, size }] of Object.entries(results)) {
  const link = document.createElement('a')
  link.href = url
  link.download = `machine-${name}.webp`
  link.textContent = `machine-${name}.webp`
  const sizes = document.createElement('pre')
  sizes.textContent = `${name}: ${JSON.stringify(size)}`
  const image = new Image()
  image.src = url
  image.style.maxWidth = '40vw'
  document.body.append(link, sizes, image)
}
