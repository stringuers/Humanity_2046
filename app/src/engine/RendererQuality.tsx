import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/** Locally generated reflections: no network HDRI and explicit GPU cleanup. */
export function MuseumReflections() {
  const getRendererState = useThree((state) => state.get)
  useEffect(() => {
    const { gl, scene, invalidate } = getRendererState()
    const room = new RoomEnvironment()
    const generator = new THREE.PMREMGenerator(gl)
    const target = generator.fromScene(room, 0.04)
    const previous = scene.environment
    const previousIntensity = scene.environmentIntensity
    scene.environment = target.texture
    scene.environmentIntensity = 0.35
    room.dispose()
    generator.dispose()
    invalidate()
    return () => {
      if (scene.environment === target.texture) {
        scene.environment = previous
        scene.environmentIntensity = previousIntensity
      }
      target.dispose()
    }
  }, [getRendererState])
  return null
}

/** Bounded quality changes from actual rendered frame deltas, not user-agent guesses. */
export function AdaptiveRenderQuality({ active }: { active: boolean }) {
  const setDpr = useThree((state) => state.setDpr)
  const initialDpr = useThree((state) => state.viewport.initialDpr)
  const ceiling = Math.min(2, Math.max(1, initialDpr))
  const sample = useRef({ seconds: 0, frames: 0, healthyWindows: 0, dpr: ceiling, warmup: 3 })
  useFrame((_, delta) => {
    const state = sample.current
    if (!active || document.hidden || delta <= 0 || delta > 0.5) {
      state.seconds = 0
      state.frames = 0
      return
    }
    if (state.warmup > 0) { state.warmup -= delta; return }
    state.seconds += delta
    state.frames += 1
    if (state.seconds < 2) return
    const average = state.seconds / state.frames
    let next = state.dpr
    if (average > 1 / 42) {
      next = Math.max(1, state.dpr - 0.25)
      state.healthyWindows = 0
    } else if (average < 1 / 57) {
      state.healthyWindows += 1
      if (state.healthyWindows >= 3) { next = Math.min(ceiling, state.dpr + 0.25); state.healthyWindows = 0 }
    } else state.healthyWindows = 0
    if (next !== state.dpr) { state.dpr = next; setDpr(next) }
    state.seconds = 0
    state.frames = 0
  })
  return null
}
