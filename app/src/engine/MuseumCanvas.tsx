import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { MuseumScene } from '@/museum/MuseumScene'
import { useMuseumStore } from '@/store/museumStore'

export function MuseumCanvas() {
  const toggleMode2d = useMuseumStore((state) => state.toggleMode2d)
  const capture = new URLSearchParams(window.location.search).has('capture')

  return (
    <div className="museum-canvas" aria-label="Interactive three-dimensional museum">
      <div className="museum-poster" aria-hidden="true">
        <div className="museum-poster__oculus" />
        <div className="museum-poster__dais" />
      </div>
      <Canvas
        shadows="percentage"
        dpr={[1, 1.5]}
        frameloop={capture ? 'demand' : 'always'}
        camera={{ position: [0, 3.6, 11.8], fov: 62, near: 0.1, far: 240 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        performance={{ min: 0.55 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 0.86
          gl.outputColorSpace = THREE.SRGBColorSpace
          gl.info.autoReset = false
        }}
        fallback={
          <div className="webgl-fallback">
            <h2>The archive needs a different doorway.</h2>
            <p>Your browser cannot open the 3D view. The complete collection remains available in accessible 2D mode.</p>
            <button className="button button--gold" onClick={toggleMode2d}>Open 2D museum</button>
          </div>
        }
      >
        <Suspense fallback={null}>
          <MuseumScene />
        </Suspense>
      </Canvas>
    </div>
  )
}
