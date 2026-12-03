import { ArrowRight, Compass, Home, LibraryBig, LoaderCircle, Map, Settings2, Volume2, VolumeX } from 'lucide-react'
import { artifacts } from '@/data/artifacts'
import { galleryRooms, roomById } from '@/data/rooms'
import { useMuseumStore, useMemoryProgress } from '@/store/museumStore'
import { ArtifactNotice, MuseumPanels } from './MuseumPanels'
import { AnnualSelection } from './AnnualArchive'

function MuseumHeader() {
  const roomId = useMuseumStore((state) => state.room)
  const panel = useMuseumStore((state) => state.panel)
  const openPanel = useMuseumStore((state) => state.openPanel)
  const travel = useMuseumStore((state) => state.travel)
  const guided = useMuseumStore((state) => state.guided)
  const toggleGuided = useMuseumStore((state) => state.toggleGuided)
  const sound = useMuseumStore((state) => state.sound)
  const toggleSound = useMuseumStore((state) => state.toggleSound)
  const ready = useMuseumStore((state) => state.sceneReady)
  const { percent } = useMemoryProgress()
  const room = roomById(roomId)

  return (
    <header className="museum-header">
      <button className="brand" onClick={() => travel('hall')} aria-label="Return to the Central Hall">
        <span className="brand__mark" aria-hidden="true"><i /><i /><i /></span>
        <span><strong>HUMANITY <em>2046</em></strong><small>{ready ? room.shortTitle : 'Restoring the archive…'}</small></span>
      </button>
      <button className="integrity-pill" onClick={() => openPanel('timeline')} aria-label={`Memory integrity ${percent} percent; open timeline`}>
        <span className="integrity-pill__ring" style={{ '--progress': `${percent * 3.6}deg` } as React.CSSProperties}><i>{percent}</i></span>
        <span>Memory<br />integrity</span>
      </button>
      <nav className="museum-tools" aria-label="Museum tools">
        <button className={panel === 'map' ? 'is-active' : ''} onClick={() => openPanel('map')} aria-label="Map"><Map size={18} /><span>Map</span></button>
        <button className={panel === 'collection' ? 'is-active' : ''} onClick={() => openPanel('collection')} aria-label="Collection"><LibraryBig size={18} /><span>Collection</span></button>
        <button className={guided ? 'is-active' : ''} onClick={toggleGuided} aria-label="Guide" aria-pressed={guided}><Compass size={18} /><span>Guide</span></button>
        <button onClick={toggleSound} aria-pressed={sound} aria-label={sound ? 'Mute ambient sound' : 'Enable ambient sound'}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}<span>Sound</span></button>
        <button onClick={() => openPanel('settings')} aria-label="Visit preferences"><Settings2 size={18} /><span>Access</span></button>
      </nav>
    </header>
  )
}

function Welcome() {
  const entered = useMuseumStore((state) => state.entered)
  const setEntered = useMuseumStore((state) => state.setEntered)
  const setMode2d = useMuseumStore((state) => state.setMode2d)
  if (entered) return null
  return (
    <section className="welcome-card" aria-labelledby="welcome-title">
      <span className="welcome-card__kicker">The Living Museum of Humanity’s Achievements</span>
      <h1 id="welcome-title">HUMANITY<br /><em>2046</em></h1>
      <p>A journey through 2006–2046. Discover the achievements we can document, the research unfolding now, and futures we may build together.</p>
      <button className="button button--gold" onClick={setEntered}>Enter the museum <ArrowRight size={17} /></button>
      <button className="text-button" onClick={() => setMode2d(true)}>Explore in accessible 2D</button>
      <span className="welcome-card__hint">Explore at your pace. Click, tap or use the keyboard.</span>
    </section>
  )
}

function RoomIntroduction() {
  const entered = useMuseumStore((state) => state.entered)
  const roomId = useMuseumStore((state) => state.room)
  const selectedArtifact = useMuseumStore((state) => state.selectedArtifact)
  const selectedYear = useMuseumStore((state) => state.selectedYear)
  const travel = useMuseumStore((state) => state.travel)
  const openPanel = useMuseumStore((state) => state.openPanel)
  if (!entered || selectedArtifact) return null
  const room = roomById(roomId)
  const isGallery = room.id.startsWith('gallery')
  return (
    <section className="room-intro" key={room.id}>
      <span>{isGallery ? 'Satellite gallery' : room.id === 'forum' ? 'The shared conclusion' : 'The Memory of Tomorrow'}</span>
      <h1>{room.id === 'collection' && selectedYear !== null ? 'The annual archive' : room.title}</h1>
      {selectedYear !== null && room.id === 'collection' ? <AnnualSelection /> : <p>{room.description}</p>}
      {room.id === 'hall' && <button className="room-action" onClick={() => travel('collection')}>Enter the Collection Walk <ArrowRight size={16} /></button>}
      {room.id === 'collection' && <><button className="room-action" onClick={() => openPanel('timeline')}>Explore all 41 years <ArrowRight size={16} /></button><button className="room-action" onClick={() => openPanel('collection')}>Browse exhibits & themes <ArrowRight size={16} /></button></>}
      {isGallery && <button className="room-action" onClick={() => openPanel('gallery', room.id)}>Approach the incomplete memory <ArrowRight size={16} /></button>}
      {room.id === 'forum' && <button className="room-action" onClick={() => openPanel('timeline')}>Reflect on your journey <ArrowRight size={16} /></button>}
    </section>
  )
}

function GuidedSuggestion() {
  const guided = useMuseumStore((state) => state.guided)
  const entered = useMuseumStore((state) => state.entered)
  const viewed = useMuseumStore((state) => state.viewedArtifacts)
  const surveyed = useMuseumStore((state) => state.surveyedGalleries)
  const selected = useMuseumStore((state) => state.selectedArtifact)
  const roomId = useMuseumStore((state) => state.room)
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const travel = useMuseumStore((state) => state.travel)
  const openPanel = useMuseumStore((state) => state.openPanel)
  if (!guided || !entered || selected) return null
  const nextArtifact = artifacts.find((artifact) => !viewed.includes(artifact.id))
  const nextGallery = galleryRooms.find((room) => !surveyed.includes(room.id))
  if (nextArtifact) {
    return <button className="guided-next" onClick={() => openArtifact(nextArtifact.id)}><Compass size={17} /><span>Suggested next</span><strong>{nextArtifact.title}</strong><ArrowRight size={17} /></button>
  }
  if (nextGallery) {
    return <button className="guided-next" onClick={() => { travel(nextGallery.id); openPanel('gallery', nextGallery.id) }}><Compass size={17} /><span>Suggested next</span><strong>{nextGallery.shortTitle}</strong><ArrowRight size={17} /></button>
  }
  if (roomId !== 'forum') {
    return <button className="guided-next" onClick={() => travel('forum')}><Compass size={17} /><span>Your constellation is complete</span><strong>Visit the Forum</strong><ArrowRight size={17} /></button>
  }
  return null
}

function ReturnControl() {
  const room = useMuseumStore((state) => state.room)
  const entered = useMuseumStore((state) => state.entered)
  const selected = useMuseumStore((state) => state.selectedArtifact)
  const travel = useMuseumStore((state) => state.travel)
  if (!entered || room === 'hall' || selected) return null
  return <button className="return-hall" onClick={() => travel('hall')}><Home size={16} /> Central Hall</button>
}

function SceneLoading() {
  const ready = useMuseumStore((state) => state.sceneReady)
  if (ready) return null
  return <div className="scene-loading" aria-live="polite"><LoaderCircle size={14} /> Loading architecture</div>
}

export function MuseumInterface() {
  return (
    <div className="museum-interface">
      <MuseumHeader />
      <Welcome />
      <RoomIntroduction />
      <GuidedSuggestion />
      <ReturnControl />
      <ArtifactNotice />
      <MuseumPanels />
      <SceneLoading />
    </div>
  )
}
