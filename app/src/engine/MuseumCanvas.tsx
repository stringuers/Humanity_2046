import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { MuseumScene } from '@/museum/MuseumScene'
import { useMuseumStore } from '@/store/museumStore'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'
import { AdaptiveRenderQuality, MuseumReflections } from './RendererQuality'

function RendererLifecycle() {
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    const canvas = gl.domElement
    const onContextLost = (event: Event) => {
      event.preventDefault()
      useMuseumStore.getState().markWebglFailed()
    }
    canvas.addEventListener('webglcontextlost', onContextLost)
    return () => {
      canvas.removeEventListener('webglcontextlost', onContextLost)
      document.body.style.cursor = ''
    }
  }, [gl])
  return null
}

export function MuseumCanvas() {
  const reducedMotion = useEffectiveReducedMotion()
  const capture = new URLSearchParams(window.location.search).has('capture')

  return (
    <div className="museum-canvas" aria-label="Musée en trois dimensions">
      <div className="museum-poster" aria-hidden="true">
        <div className="museum-poster__oculus" />
        <div className="museum-poster__dais" />
      </div>
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        frameloop={capture || reducedMotion ? 'demand' : 'always'}
        camera={{ position: [0, 3.6, 11.8], fov: 62, near: 0.1, far: 240 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        performance={{ min: 0.55 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 0.86
          gl.outputColorSpace = THREE.SRGBColorSpace
          gl.info.autoReset = false
        }}
        // R3F renders this prop as children of <canvas>. The accessibility tree
        // exposes those children even while WebGL is drawing, so a failure message
        // here is reported as a live error. Real failure uses markWebglFailed().
        fallback={null}
      >
        <RendererLifecycle />
        <MuseumReflections />
        <AdaptiveRenderQuality active={!capture && !reducedMotion} />
        <Suspense fallback={null}>
          <MuseumScene />
        </Suspense>
      </Canvas>
    </div>
  )
}
