import * as THREE from 'three'

/** Specks of dust, out of focus. They are few and faint, and only show how deep the space is. */
const DUST = 70

// Colours are written as they appear on the screen. The edges match the page: see uPage.
const vertexShader = `
  varying vec2 vPlace;
  void main() {
    vPlace = position.xy * 0.5;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`
const fragmentShader = `
  uniform vec3 uPage;
  uniform vec2 uView;
  uniform vec2 uFocus;
  uniform float uAspect;
  varying vec2 vPlace;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float haze(vec2 p) {
    return noise(p) * 0.6 + noise(p * 2.1 + 5.2) * 0.28 + noise(p * 4.3 + 9.7) * 0.12;
  }

  void main() {
    vec2 place = vPlace * vec2(uAspect, 1.0);
    vec2 away = place - uFocus * vec2(uAspect, 1.0);

    // A light far behind the machine, and two banks of haze in front of it. The near one
    // moves more.
    float light = exp(-dot(away, away) * 3.2);
    place += 0.5 * vec2(noise(place * 1.3 + 1.7), noise(place * 1.3 + 8.3));
    float far = haze(place * vec2(1.1, 1.7) + uView * 0.25 + 3.0);
    float near = haze(place * vec2(0.8, 1.3) + uView * 0.7 + 11.0);

    vec3 color = uPage;
    color += vec3(0.055, 0.205, 0.3) * light * (0.35 + 0.95 * far);
    color += vec3(0.02, 0.055, 0.085) * smoothstep(0.35, 0.8, near);
    color *= 1.0 - 0.35 * smoothstep(0.45, 0.75, near) * light;

    // Back to the page's own colour at the top and the bottom
    color = mix(uPage, color, smoothstep(0.5, 0.08, abs(vPlace.y)));
    // A little noise, or the dark gradients would show as bands
    color += (hash(gl_FragCoord.xy) - 0.5) / 128.0;
    gl_FragColor = vec4(color, 1.0);
  }
`

export interface Backdrop {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  /** Both in -1..1 or so. A small move of the camera is all the parallax there is. */
  move: (across: number, down: number) => void
  /** Where the light is: fractions of the canvas from its middle, right and down */
  focus: (right: number, down: number) => void
  resize: (aspect: number) => void
}

export function createBackdrop(pageColor: string): Backdrop {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 10, 4000)

  const page = new THREE.Color().setStyle(pageColor, THREE.LinearSRGBColorSpace)
  const uniforms = {
    uPage: { value: page },
    uView: { value: new THREE.Vector2() },
    uFocus: { value: new THREE.Vector2() },
    uAspect: { value: 1 }
  }
  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false
    })
  )
  haze.frustumCulled = false
  haze.renderOrder = -1

  const random = seeded(21)
  const positions: number[] = []
  const colors: number[] = []
  for (let i = 0; i < DUST; i++) {
    const depth = 350 + random() * 1500
    positions.push((random() - 0.5) * depth * 2.4, (random() - 0.5) * depth * 1.3, -depth)
    const light = 0.06 + 0.2 * random() ** 2
    colors.push(light * 0.55, light * 0.85, light)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  const dust = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map: drawSpeck(),
      size: 7,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  )
  scene.add(haze, dust)

  return {
    scene,
    camera,
    move(across, down) {
      camera.position.set(across * 90, -down * 110, 0)
      uniforms.uView.value.set(across, -down)
    },
    focus(right, down) {
      uniforms.uFocus.value.set(right, -down)
    },
    resize(aspect) {
      camera.aspect = uniforms.uAspect.value = aspect
      camera.updateProjectionMatrix()
    }
  }
}

/** The same dust on every visit */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

function drawSpeck(): THREE.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const context = canvas.getContext('2d')!
  const glow = context.createRadialGradient(16, 16, 0, 16, 16, 16)
  glow.addColorStop(0, '#fff')
  glow.addColorStop(1, 'rgb(255 255 255 / 0%)')
  context.fillStyle = glow
  context.fillRect(0, 0, 32, 32)
  return new THREE.CanvasTexture(canvas)
}
