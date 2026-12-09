// While the 3D model loads, the landing page shows a picture of the same machine. It has to sit
// exactly where the model will appear, at every screen size, so it is placed with the same camera
// maths as scene.ts. The pictures and their sizes come from docs/scripts/poster.

/** Measured by docs/scripts/poster, in pixels of the picture */
export interface PosterSize {
  /** Pixels of the picture per CSS pixel of screen height, divided by `fit`, see scene.ts */
  scale: number
  /** Where the camera's target is in the picture: the middle of the screen, before the offset */
  centreX: number
  centreY: number
  width: number
  height: number
}

/** How wide the machine is in the first shot, in screen heights, when `fit` is 1 */
export const MACHINE_WIDTH = 0.82

export interface Poster {
  src: string
  size: PosterSize
}

/** Rendered at 1440 × 900 and at 390 × 844. Remake both whenever scene.ts or the model changes. */
export const POSTERS: { wide: Poster; narrow: Poster } = {
  wide: {
    src: '/machine-wide.webp',
    size: { scale: 1800, centreX: 748, centreY: 582, width: 1470, height: 1267 }
  },
  narrow: {
    src: '/machine-narrow.webp',
    size: { scale: 593.04, centreX: 241, centreY: 206.5, width: 480, height: 419 }
  }
}

/** The same as `fit` in scene.ts, before `zoom`: narrow screens stand further back */
const fitFor = (width: number, height: number): number => Math.max(1, 1.15 / (width / height))

/**
 * Where to put the picture on a stage of this size, with the machine moved by `offset`
 * (fractions of the stage, right and down, like `Framing.intro` in scene.ts).
 */
export function placePoster(
  width: number,
  height: number,
  offset: [number, number],
  zoom = 1
): { poster: Poster; left: number; top: number; width: number; height: number } {
  const fit = fitFor(width, height) * zoom
  // The narrow picture was rendered from further back, so its perspective is the closer match
  const poster = fit > 1.3 ? POSTERS.narrow : POSTERS.wide
  const { size } = poster
  // CSS pixels per pixel of the picture
  const shrink = height / fit / size.scale
  const centreX = width * (0.5 + offset[0])
  const centreY = height * (0.5 + offset[1])
  return {
    poster,
    left: centreX - size.centreX * shrink,
    top: centreY - size.centreY * shrink,
    width: size.width * shrink,
    height: size.height * shrink
  }
}
