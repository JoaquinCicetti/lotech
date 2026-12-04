import { THREE_COLORS } from '@renderer/constants/theme'
import * as THREE from 'three'
import { AnimationColors, AnimationConfig } from './types'

export const ANIMATION_COLORS: AnimationColors = {
  base: new THREE.Color(THREE_COLORS.model.base),
  pulse: new THREE.Color(THREE_COLORS.model.pulse),
}

export const DEFAULT_ANIMATION_CONFIG: AnimationConfig = {
  pulseSpeed: 5,
  lerpSpeed: 0.6,
  rotationSpeed: 0.1,
}

export const MODEL_SCALE = 15
// Elevator travel in the model's own units (mm), and the same travel in the scene.
export const ELEVATOR_MAX_HEIGHT = 70
export const ELEVATOR_UNITS_TO_SCENE = MODEL_SCALE / 1000
// Sensor readings arrive every 100 ms. This hides the steps with a lag of about 80 ms.
export const ELEVATOR_DAMPING = 12
export const GRINDER_KNIFE_SPEED = 50
export const WHEEL_ROTATION_SPEED = 3
