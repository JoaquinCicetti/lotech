import { useFrame, useThree } from '@react-three/fiber'
import React, { useRef } from 'react'
import * as THREE from 'three'

interface ViewFrameProps {
  /** The part of the window that the panels leave free */
  frameRef: React.RefObject<HTMLElement | null>
}

/**
 * The canvas fills the window and never changes size when a panel opens, because resizing it
 * makes the picture jump. Instead, this centres the view on the free part, follows it while
 * the panels move, and draws nothing behind them.
 */
export const ViewFrame: React.FC<ViewFrameProps> = ({ frameRef }) => {
  const gl = useThree((state) => state.gl)
  const last = useRef('')

  useFrame(({ camera, size }) => {
    if (!frameRef.current || !(camera instanceof THREE.PerspectiveCamera)) return
    const canvas = gl.domElement.getBoundingClientRect()
    const frame = frameRef.current.getBoundingClientRect()
    const { width, height } = frame
    if (width < 1 || height < 1) return
    const left = frame.left - canvas.left
    const top = frame.top - canvas.top

    const key = [camera.uuid, left, top, width, height, size.width, size.height].join()
    if (key === last.current) return
    last.current = key

    camera.aspect = width / height
    camera.setViewOffset(width, height, -left, -top, size.width, size.height)
    gl.setScissor(left, size.height - top - height, width, height)
    gl.setScissorTest(true)
  })

  return null
}
