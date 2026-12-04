import { lazy, Suspense } from 'react'
import { AccessibleMuseum } from '@/components/AccessibleMuseum'
import { MuseumInterface } from '@/components/MuseumInterface'
import { WorldHud } from '@/world/WorldHud'
import { MuseumBoundary } from '@/engine/MuseumBoundary'
import { useAmbientSound } from '@/hooks/useAmbientSound'
import { useMuseumStore } from '@/store/museumStore'

const MuseumCanvas = lazy(() => import('@/engine/MuseumCanvas').then((module) => ({ default: module.MuseumCanvas })))

export default function App() {
  const mode2d = useMuseumStore((state) => state.mode2d)
  const toggleMode2d = useMuseumStore((state) => state.toggleMode2d)
  useAmbientSound()

  return (
    <main className={`museum-app ${mode2d ? 'is-2d' : ''}`}>
      {!mode2d && <button className="skip-link" onClick={toggleMode2d}>Passer au musée accessible en 2D</button>}
      {mode2d ? <AccessibleMuseum /> : (
        <div className="museum-3d-layer">
          <MuseumBoundary>
            <Suspense fallback={<p role="status">Ouverture du musée en 3D…</p>}>
              <MuseumCanvas />
            </Suspense>
          </MuseumBoundary>
          <MuseumInterface />
          <WorldHud />
        </div>
      )}
    </main>
  )
}
