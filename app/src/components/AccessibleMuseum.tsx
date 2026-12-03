import { AnnualArchive } from './AnnualArchive'
import { ThematicDirectory } from './ThematicDirectory'
import { ExhibitEvidence } from './ExhibitEvidence'
import { ArrowLeft, ArrowRight, Box, Check, Compass, Home, RotateCcw } from 'lucide-react'
import { artifacts, getArtifact } from '@/data/artifacts'
import { roomById, rooms } from '@/data/rooms'
import { useMuseumStore, useMemoryProgress } from '@/store/museumStore'

export function AccessibleMuseum() {
  const roomId = useMuseumStore((state) => state.room)
  const selected = useMuseumStore((state) => state.selectedArtifact)
  const viewed = useMuseumStore((state) => state.viewedArtifacts)
  const surveyed = useMuseumStore((state) => state.surveyedGalleries)
  const travel = useMuseumStore((state) => state.travel)
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const closeArtifact = useMuseumStore((state) => state.closeArtifact)
  const survey = useMuseumStore((state) => state.surveyGallery)
  const toggle2d = useMuseumStore((state) => state.toggleMode2d)
  const reset = useMuseumStore((state) => state.resetProgress)
  const { percent, viewed: viewedCount, surveyed: surveyedCount } = useMemoryProgress()
  const room = roomById(roomId)
  const artifact = getArtifact(selected)

  return (
    <div className="accessible-museum">
      <header className="accessible-header">
        <button className="brand" onClick={() => travel('hall')}>
          <span className="brand__mark" aria-hidden="true"><i /><i /><i /></span>
          <span><strong>HUMANITY <em>2046</em></strong><small>Accessible collection</small></span>
        </button>
        <button className="button button--ghost" onClick={toggle2d}><Box size={17} /> Return to 3D</button>
      </header>
      <nav className="accessible-nav" aria-label="Museum rooms">
        {rooms.map((item) => <button key={item.id} className={item.id === roomId ? 'is-active' : ''} onClick={() => travel(item.id)}>{item.shortTitle}</button>)}
      </nav>
      <div className="accessible-main">
        <div className="accessible-progress">
          <span>Memory integrity</span><div><i style={{ width: `${percent}%` }} /></div><strong>{percent}%</strong>
        </div>
        {artifact ? (
          <article className="accessible-artifact">
            <button className="text-button" onClick={closeArtifact}><ArrowLeft size={16} /> Back to the collection</button>
            <div className="artifact-notice__meta"><span>{artifact.year}</span><span>{artifact.collection}</span></div>
            {artifact.speculative && <div className="fiction-label">Speculative fiction · not a documented achievement</div>}
            <h1>{artifact.title}</h1>
            <p className="artifact-people">{artifact.people}</p>
            <p>{artifact.story}</p><h2>Why it matters</h2><p>{artifact.impact}</p><ExhibitEvidence artifact={artifact} />
          </article>
        ) : (
          <>
            <section className="accessible-room-title"><span>{room.id.startsWith('gallery') ? 'Challenge gallery' : 'Museum space'}</span><h1>{room.title}</h1><p>{room.description}</p></section>
            {roomId === 'hall' && (
              <section className="accessible-section"><h2>Your visit</h2><p>Explore the archive from 2006 to 2046, by year or theme. Each exhibit carries its evidence, sources and limitations. Discoveries return light to the Forum’s possibility tree; gallery surveys are narrative progress, not completed competition challenges.</p><button className="button button--gold" onClick={() => travel('collection')}>Begin the Collection Walk <ArrowRight size={17} /></button><ThematicDirectory /></section>
            )}
            {roomId === 'collection' && (
              <section className="accessible-section"><h2>Explore the annual archive</h2><AnnualArchive /><h2>Objects in chronological order</h2><div className="accessible-artifacts">{artifacts.map((item) => <button key={item.id} onClick={() => openArtifact(item.id)}><span>{item.year}</span><strong>{item.title}</strong><small>{item.evidenceStatus ?? 'UNRESOLVED'}</small>{viewed.includes(item.id) ? <Check size={18} /> : <ArrowRight size={18} />}</button>)}</div><ThematicDirectory /></section>
            )}
            {roomId.startsWith('gallery-') && (
              <section className="accessible-section"><h2>{surveyed.includes(roomId) ? 'Threshold restored' : 'An incomplete memory'}</h2><p>This is a narrative prelude and integration space, not the missing challenge itself. Its official mechanic will be added when the statement is available.</p>{!surveyed.includes(roomId) && <button className="button button--gold" onClick={() => survey(roomId)}>Restore the threshold</button>}</section>
            )}
            {roomId === 'forum' && (
              <section className="accessible-section"><h2>Your possibility constellation</h2><p>You have remembered {viewedCount} of 6 collection objects and restored {surveyedCount} of 5 gallery thresholds.</p><div className="constellation-list">{artifacts.map((item) => <span key={item.id} className={viewed.includes(item.id) ? 'is-found' : ''}>{item.year} · {item.title}</span>)}</div></section>
            )}
          </>
        )}
      </div>
      <footer className="accessible-footer"><span><Compass size={15} /> Click or tap to explore. No timed actions.</span><span><Home size={15} /> Progress stays in this browser only.</span><button onClick={reset}><RotateCcw size={14} /> Reset visit</button></footer>
    </div>
  )
}
