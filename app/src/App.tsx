import { AccessibleMuseum } from '@/components/AccessibleMuseum'
import { MuseumInterface } from '@/components/MuseumInterface'
import { MuseumCanvas } from '@/engine/MuseumCanvas'
import { MuseumBoundary } from '@/engine/MuseumBoundary'
import { useAmbientSound } from '@/hooks/useAmbientSound'
import { useMuseumStore } from '@/store/museumStore'

export default function App() {
  const mode2d = useMuseumStore((state) => state.mode2d)
  const toggleMode2d = useMuseumStore((state) => state.toggleMode2d)
  useAmbientSound()

  return (
    <main className={`museum-app ${mode2d ? 'is-2d' : ''}`}>
      {!mode2d && <button className="skip-link" onClick={toggleMode2d}>Switch to accessible 2D museum</button>}
      <div className="museum-3d-layer" aria-hidden={mode2d} inert={mode2d ? true : undefined}>
        <MuseumBoundary>
          <MuseumCanvas />
          <MuseumInterface />
        </MuseumBoundary>
      </div>
      {mode2d && <AccessibleMuseum />}
    </main>
  )
}
