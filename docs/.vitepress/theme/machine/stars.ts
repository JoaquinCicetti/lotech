import * as THREE from 'three'

// Far stars are many, small and faint. The few near ones move more, which gives the depth.
const LAYERS = [
  { count: 900, near: 1500, far: 2600, size: 1.9, brightness: 0.7 },
  { count: 170, near: 800, far: 1500, size: 2.7, brightness: 0.95 },
  { count: 28, near: 450, far: 800, size: 3.8, brightness: 1.2 }
]

export interface Stars {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  /** Both in -1..1 or so. A small move of the camera is all the parallax there is. */
  move: (across: number, down: number) => void
  resize: (aspect: number, pixelRatio: number) => void
}

export function createStars(): Stars {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 10, 4000)
  const random = seeded(21)
  const dot = drawDot()

  const materials = LAYERS.map(({ count, near, far, size, brightness }) => {
    const positions: number[] = []
    const colors: number[] = []
    for (let i = 0; i < count; i++) {
      const depth = near + random() * (far - near)
      positions.push((random() - 0.5) * depth * 2.6, (random() - 0.5) * depth * 1.5, -depth)
      const light = brightness * (0.25 + 0.75 * random() ** 2)
      const warmth = random()
      colors.push(light * (0.72 + 0.28 * warmth), light * (0.86 + 0.12 * warmth), light)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    const material = new THREE.PointsMaterial({
      map: dot,
      vertexColors: true,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
    scene.add(new THREE.Points(geometry, material))
    return { material, size }
  })

  return {
    scene,
    camera,
    move(across, down) {
      camera.position.set(across * 90, -down * 110, 0)
    },
    resize(aspect, pixelRatio) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      for (const { material, size } of materials) material.size = size * pixelRatio
    }
  }
}

/** The same sky on every visit */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

function drawDot(): THREE.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const context = canvas.getContext('2d')!
  const glow = context.createRadialGradient(16, 16, 0, 16, 16, 16)
  glow.addColorStop(0, '#fff')
  glow.addColorStop(0.45, 'rgb(255 255 255 / 75%)')
  glow.addColorStop(1, 'rgb(255 255 255 / 0%)')
  context.fillStyle = glow
  context.fillRect(0, 0, 32, 32)
  return new THREE.CanvasTexture(canvas)
}
