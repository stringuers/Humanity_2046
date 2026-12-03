import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Headphones, MapPin, Pause, Play, RotateCcw, X } from 'lucide-react'
import { artifacts, getArtifact, timelineYears } from '@/data/artifacts'
import { galleryRooms, roomById, rooms } from '@/data/rooms'
import { useMuseumStore, useMemoryProgress } from '@/store/museumStore'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

function CloseButton() {
  const close = useMuseumStore((state) => state.closePanel)
  return (
    <button className="icon-button modal-close" onClick={close} aria-label="Close panel">
      <X size={19} />
    </button>
  )
}

function MapPanel() {
  const discovered = useMuseumStore((state) => state.discoveredRooms)
  const travel = useMuseumStore((state) => state.travel)
  const current = useMuseumStore((state) => state.room)
  return (
    <>
      <DialogTitle className="modal-title">Museum map</DialogTitle>
      <DialogDescription className="modal-description">
        Return instantly to any space you have discovered. Sealed spaces can first be reached through their doorway in the Central Hall.
      </DialogDescription>
      <div className="floorplan" aria-label="Museum floor plan">
        <div className="floorplan__hall" />
        <div className="floorplan__walk" />
        {rooms.map((room) => {
          const unlocked = discovered.includes(room.id)
          return (
            <button
              key={room.id}
              className={`floorplan__room ${current === room.id ? 'is-current' : ''}`}
              style={{ left: `${room.map[0]}%`, top: `${room.map[1]}%`, '--room-accent': room.accent } as React.CSSProperties}
              disabled={!unlocked}
              onClick={() => travel(room.id)}
              aria-label={`${room.shortTitle}${unlocked ? '' : ', not yet discovered'}`}
            >
              <MapPin size={14} />
              <span>{room.shortTitle}</span>
            </button>
          )
        })}
      </div>
      <div className="map-key"><span><i className="key-discovered" /> Discovered</span><span><i /> Not yet discovered</span></div>
    </>
  )
}

function CollectionPanel() {
  const [filter, setFilter] = useState<'all' | 'history' | 'future'>('all')
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const viewed = useMuseumStore((state) => state.viewedArtifacts)
  const filtered = artifacts.filter((artifact) => filter === 'all' || (filter === 'future') === artifact.speculative)
  return (
    <>
      <DialogTitle className="modal-title">The Collection Walk</DialogTitle>
      <DialogDescription className="modal-description">Chronology is a path, not a rule. Choose any object to approach it in the museum.</DialogDescription>
      <div className="segmented" aria-label="Filter collection">
        {(['all', 'history', 'future'] as const).map((value) => (
          <button key={value} className={filter === value ? 'is-active' : ''} onClick={() => setFilter(value)}>
            {value === 'all' ? 'All objects' : value === 'history' ? 'Documented' : 'Speculative'}
          </button>
        ))}
      </div>
      <div className="collection-list">
        {filtered.map((artifact) => (
          <button key={artifact.id} className="collection-item" onClick={() => openArtifact(artifact.id)}>
            <span className="collection-item__year">{artifact.year}</span>
            <span className="collection-item__body">
              <strong>{artifact.title}</strong>
              <small>{artifact.collection} · {artifact.speculative ? 'Speculative fiction' : 'Documented history'}</small>
            </span>
            {viewed.includes(artifact.id) ? <Check size={17} /> : <ArrowRight size={17} />}
          </button>
        ))}
      </div>
    </>
  )
}

function TimelinePanel() {
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const { percent, viewed, surveyed } = useMemoryProgress()
  return (
    <>
      <DialogTitle className="modal-title">The living timeline</DialogTitle>
      <DialogDescription className="modal-description">
        The archive begins in 2006 and reaches toward 2046. Documented events and imagined futures share a structure, never the same label.
      </DialogDescription>
      <div className="memory-integrity">
        <div><strong>{percent}%</strong><span>memory integrity</span></div>
        <div className="memory-integrity__track"><i style={{ width: `${percent}%` }} /></div>
        <p>{viewed} of 6 collection memories · {surveyed} of 5 gallery thresholds</p>
      </div>
      <div className="timeline-list">
        {timelineYears.map((year) => {
          const artifact = artifacts.find((item) => item.year === year)
          if (!artifact) {
            return (
              <div className="timeline-event timeline-event--empty" key={year}>
                <span>{year}</span><div><strong>{year === 2006 ? 'The archive opens' : 'A memory still forming'}</strong><small>{year === 2006 ? 'The museum’s chronological horizon begins.' : 'Your return point remains beyond the collection.'}</small></div>
              </div>
            )
          }
          return (
            <button className="timeline-event" key={year} onClick={() => openArtifact(artifact.id)}>
              <span>{year}</span><div><strong>{artifact.title}</strong><small>{artifact.speculative ? 'Speculative fiction' : artifact.collection}</small></div><ArrowRight size={17} />
            </button>
          )
        })}
      </div>
    </>
  )
}

function GalleryPanel() {
  const selected = useMuseumStore((state) => state.selectedGallery)
  const surveyed = useMuseumStore((state) => state.surveyedGalleries)
  const survey = useMuseumStore((state) => state.surveyGallery)
  const travel = useMuseumStore((state) => state.travel)
  const room = roomById(selected ?? 'gallery-01')
  const isSurveyed = surveyed.includes(room.id)
  const index = galleryRooms.findIndex((item) => item.id === room.id) + 1
  return (
    <>
      <span className="modal-kicker">Challenge gallery 0{index}</span>
      <DialogTitle className="modal-title">{room.title}</DialogTitle>
      <DialogDescription className="modal-description">{room.description}</DialogDescription>
      <div className={`threshold-visual ${isSurveyed ? 'is-restored' : ''}`} style={{ '--room-accent': room.accent } as React.CSSProperties}>
        <span /><i /><b />
      </div>
      <div className="challenge-status">
        <strong>{isSurveyed ? 'The threshold remembers you.' : 'A prelude, not the challenge itself.'}</strong>
        <p>{isSurveyed
          ? 'The integration point is stable. The actual mechanic remains intentionally unbuilt until its official statement is supplied.'
          : 'Restore this doorway to reserve its place in the shared story. This does not claim to complete the missing challenge.'}</p>
      </div>
      <div className="integration-note">
        <span>Prepared integration points</span>
        <code>NAV_GALLERY_0{index}</code><code>HOTSPOT_CHALLENGE_0{index}</code><code>2D_INTERFACE_SLOT</code>
      </div>
      {!isSurveyed && <button className="button button--gold button--wide" onClick={() => survey(room.id)}>Restore the threshold</button>}
      <button className="button button--ghost button--wide" onClick={() => travel('hall')}><ArrowLeft size={16} /> Return to Central Hall</button>
    </>
  )
}

function SettingsPanel() {
  const [confirmReset, setConfirmReset] = useState(false)
  const reduced = useMuseumStore((state) => state.reducedMotion)
  const mode2d = useMuseumStore((state) => state.mode2d)
  const guided = useMuseumStore((state) => state.guided)
  const toggleReduced = useMuseumStore((state) => state.toggleReducedMotion)
  const toggle2d = useMuseumStore((state) => state.toggleMode2d)
  const toggleGuided = useMuseumStore((state) => state.toggleGuided)
  const reset = useMuseumStore((state) => state.resetProgress)
  const close = useMuseumStore((state) => state.closePanel)
  return (
    <>
      <DialogTitle className="modal-title">Visit preferences</DialogTitle>
      <DialogDescription className="modal-description">Make the museum comfortable without losing access to its stories.</DialogDescription>
      <div className="settings-list">
        <button role="switch" aria-checked={reduced} onClick={toggleReduced}><span><strong>Reduced motion</strong><small>Instant camera changes and still sculptures</small></span><i className={reduced ? 'is-on' : ''} /></button>
        <button role="switch" aria-checked={guided} onClick={toggleGuided}><span><strong>Guided suggestions</strong><small>A quiet prompt toward the next undiscovered memory</small></span><i className={guided ? 'is-on' : ''} /></button>
        <button role="switch" aria-checked={mode2d} onClick={toggle2d}><span><strong>Accessible 2D museum</strong><small>Room navigation and complete notices without WebGL</small></span><i className={mode2d ? 'is-on' : ''} /></button>
      </div>
      <p className="storage-note">Progress and preferences are stored in this browser only. They do not sync across devices, and clearing browser data removes them.</p>
      {!confirmReset ? (
        <button className="button button--danger button--wide" onClick={() => setConfirmReset(true)}><RotateCcw size={16} /> Reset visit progress</button>
      ) : (
        <div className="reset-confirm"><p>Forget every discovered object and restored threshold?</p><div><button className="button button--danger" onClick={() => { reset(); close() }}>Yes, reset</button><button className="button button--ghost" onClick={() => setConfirmReset(false)}>Keep my visit</button></div></div>
      )}
    </>
  )
}

export function MuseumPanels() {
  const panel = useMuseumStore((state) => state.panel)
  const close = useMuseumStore((state) => state.closePanel)
  return (
    <Dialog open={panel !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className={`museum-modal museum-modal--${panel ?? 'none'}`} showCloseButton={false}>
        <CloseButton />
        {panel === 'map' && <MapPanel />}
        {panel === 'collection' && <CollectionPanel />}
        {panel === 'timeline' && <TimelinePanel />}
        {panel === 'gallery' && <GalleryPanel />}
        {panel === 'settings' && <SettingsPanel />}
      </DialogContent>
    </Dialog>
  )
}

export function ArtifactNotice() {
  const selected = useMuseumStore((state) => state.selectedArtifact)
  const close = useMuseumStore((state) => state.closeArtifact)
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const [speaking, setSpeaking] = useState(false)
  const artifact = getArtifact(selected)
  useEffect(() => {
    setSpeaking(false)
    return () => window.speechSynthesis?.cancel()
  }, [selected])
  if (!artifact) return null
  const index = artifacts.findIndex((item) => item.id === artifact.id)

  const speak = () => {
    if (!('speechSynthesis' in window)) return
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const utterance = new SpeechSynthesisUtterance(`${artifact.title}. ${artifact.story} ${artifact.impact}`)
    utterance.rate = 0.94
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
    setSpeaking(true)
  }

  return (
    <aside className="artifact-notice" role="dialog" aria-modal="false" aria-labelledby="artifact-title" onKeyDown={(event) => event.key === 'Escape' && close()}>
      <button className="icon-button artifact-notice__close" onClick={close} aria-label="Close artifact notice" autoFocus><X size={19} /></button>
      <div className="artifact-notice__meta"><span>{artifact.year}</span><span>{artifact.collection}</span></div>
      {artifact.speculative && <div className="fiction-label">Speculative fiction · not a documented achievement</div>}
      <h2 id="artifact-title">{artifact.title}</h2>
      <p className="artifact-people">{artifact.people}</p>
      <div className="artifact-notice__copy"><p>{artifact.story}</p><h3>Why it matters</h3><p>{artifact.impact}</p></div>
      {'speechSynthesis' in window && <button className="listen-button" onClick={speak}><Headphones size={17} /> {speaking ? 'Stop audio notice' : 'Listen to this notice'} {speaking ? <Pause size={15} /> : <Play size={15} />}</button>}
      <div className="artifact-notice__nav">
        <button className="button button--ghost" disabled={index === 0} onClick={() => { window.speechSynthesis?.cancel(); setSpeaking(false); openArtifact(artifacts[index - 1].id) }}><ArrowLeft size={16} /> Previous</button>
        <span>{index + 1} / {artifacts.length}</span>
        <button className="button button--ghost" disabled={index === artifacts.length - 1} onClick={() => { window.speechSynthesis?.cancel(); setSpeaking(false); openArtifact(artifacts[index + 1].id) }}>Next <ArrowRight size={16} /></button>
      </div>
    </aside>
  )
}
