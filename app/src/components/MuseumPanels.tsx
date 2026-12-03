import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Compass,
  Headphones,
  Landmark,
  LibraryBig,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react'
import { artifacts, getArtifact } from '@/data/artifacts'
import { challengeSlots } from '@/data/catalog'
import { galleryRooms, roomById, rooms } from '@/data/rooms'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'
import { useMuseumStore } from '@/store/museumStore'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { AnnualArchive } from './AnnualArchive'
import { ArtifactInspectionStage } from './ArtifactInspectionStage'
import { CylinderCarousel } from './CylinderCarousel'
import { ThematicDirectory } from './ThematicDirectory'
import { ExhibitEditorialContext, ExhibitEvidence } from './ExhibitEvidence'
import { getExhibitThemeTitle } from './evidenceMeta'
import { EvidenceStatusBadge, VisitorEmblemMark } from './EvidenceBadge'
import { ForumReflectionContent } from './ForumReflection'
import { VISITOR_EMBLEMS, useVisitorProfile } from './visitorProfile'
import type { Artifact, RoomId } from '@/types/museum'

function CloseButton({ onClose }: { onClose?: () => void }) {
  const close = useMuseumStore((state) => state.closePanel)
  return (
    <button type="button" className="icon-button modal-close" onClick={onClose ?? close} aria-label="Close panel">
      <X size={19} />
    </button>
  )
}

function shortMapCode(id: RoomId): string {
  if (id === 'hall') return 'H'
  if (id === 'collection') return 'CW'
  if (id === 'forum') return 'F'
  return id.replace('gallery-', '')
}

function roomCategoryLabel(id: RoomId): string {
  if (id === 'hall') return 'Central atrium'
  if (id === 'collection') return '41-year walk'
  if (id === 'forum') return 'Shared finale'
  return 'Challenge prelude'
}

function MapPanel() {
  const travel = useMuseumStore((state) => state.travel)
  const current = useMuseumStore((state) => state.room)
  const surveyed = useMuseumStore((state) => state.surveyedGalleries)
  const discovered = useMuseumStore((state) => state.discoveredRooms)
  const hall = roomById('hall')

  return (
    <>
      <span className="modal-kicker">Spatial architecture</span>
      <DialogTitle className="modal-title">Museum map</DialogTitle>
      <DialogDescription className="modal-description">
        Travel directly to any wing of HUMANITY 2046. Challenge archives are architectural preludes awaiting their
        official competition briefs.
      </DialogDescription>

      <div className="floorplan" aria-label="Museum floor plan">
        <svg className="floorplan__lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <circle cx={hall.map[0]} cy={hall.map[1]} r="16" className="floorplan__ring-outer" />
          <circle cx={hall.map[0]} cy={hall.map[1]} r="10.5" className="floorplan__ring-inner" />
          {rooms
            .filter((room) => room.id !== 'hall')
            .map((room) => (
              <line
                key={room.id}
                x1={hall.map[0]}
                y1={hall.map[1]}
                x2={room.map[0]}
                y2={room.map[1]}
                className={room.id === 'collection' || room.id === 'forum' ? 'floorplan__axis' : 'floorplan__spoke'}
              />
            ))}
        </svg>
        <div className="floorplan__walk" aria-hidden="true" />
        {rooms.map((room) => {
          const isCurrent = current === room.id
          const isGallery = room.id.startsWith('gallery-')
          const isRestored = isGallery && surveyed.includes(room.id)
          const isVisited = discovered.includes(room.id)
          return (
            <button
              key={room.id}
              type="button"
              className={[
                'floorplan__room',
                isCurrent ? 'is-current' : '',
                isRestored ? 'is-restored' : '',
                isVisited ? 'is-visited' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ left: `${room.map[0]}%`, top: `${room.map[1]}%`, '--room-accent': room.accent } as React.CSSProperties}
              onClick={() => travel(room.id)}
              aria-label={`Travel to ${room.shortTitle} (${room.title}${isCurrent ? ', current location' : ''})`}
              aria-current={isCurrent ? 'location' : undefined}
            >
              <span className="floorplan__icon" aria-hidden="true">
                {room.id === 'hall' && <Landmark size={13} />}
                {room.id === 'collection' && <LibraryBig size={13} />}
                {room.id === 'forum' && <Sparkles size={13} />}
                {isGallery && (isRestored ? <Check size={13} /> : <Compass size={13} />)}
              </span>
              <span className="floorplan__code" aria-hidden="true">{shortMapCode(room.id)}</span>
              <span className="floorplan__label">{room.shortTitle}</span>
            </button>
          )
        })}
      </div>

      <div className="map-directory" aria-label="All museum spaces">
        {rooms.map((room) => {
          const isCurrent = current === room.id
          const isRestored = surveyed.includes(room.id)
          return (
            <button
              key={room.id}
              type="button"
              className={`map-directory__item ${isCurrent ? 'is-current' : ''}`}
              onClick={() => travel(room.id)}
              aria-current={isCurrent ? 'location' : undefined}
            >
              <span className="map-directory__code">{shortMapCode(room.id)}</span>
              <span className="map-directory__text">
                <strong>{room.shortTitle} · {room.title}</strong>
                <small>
                  {roomCategoryLabel(room.id)}
                  {isRestored ? ' · Threshold reserved' : ''}
                  {isCurrent ? ' · You are here' : ''}
                </small>
              </span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          )
        })}
      </div>

      <p className="storage-note">All spaces are open from the start. Explore in any order, with no timers.</p>
    </>
  )
}

function CollectionPanel() {
  const [filter, setFilter] = useState<'all' | 'history' | 'future' | 'saved'>('all')
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const viewed = useMuseumStore((state) => state.viewedArtifacts)
  const { profile } = useVisitorProfile()

  const filtered = artifacts.filter((artifact) => {
    if (filter === 'all') return true
    if (filter === 'saved') return profile.savedArtifacts.includes(artifact.id)
    return (filter === 'future') === artifact.speculative
  })

  return (
    <>
      <span className="modal-kicker">Curated archive · 2006–2046</span>
      <DialogTitle className="modal-title">The Collection Walk</DialogTitle>
      <DialogDescription className="modal-description">
        Chronology is a path, not a rule. Filter by evidence category or inspect your saved discoveries.
      </DialogDescription>
      <div className="segmented" role="group" aria-label="Filter collection">
        {(['all', 'history', 'future', 'saved'] as const).map((value) => (
          <button
            key={value}
            type="button"
            className={filter === value ? 'is-active' : ''}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {value === 'all'
              ? 'All objects'
              : value === 'history'
                ? 'Documented'
                : value === 'future'
                  ? 'Speculative'
                  : `Saved (${profile.savedArtifacts.length})`}
          </button>
        ))}
      </div>
      {filtered.length > 0 ? (
        <div className="collection-list">
          {filtered.map((artifact) => {
            const isSaved = profile.savedArtifacts.includes(artifact.id)
            return (
              <button
                key={artifact.id}
                type="button"
                className="collection-item"
                onClick={() => openArtifact(artifact.id)}
              >
                <span className="collection-item__year">{artifact.year}</span>
                <span className="collection-item__body">
                  <strong>{artifact.title}</strong>
                  <span className="collection-item__meta">
                    <EvidenceStatusBadge status={artifact.evidenceStatus} compact />
                    <small>{artifact.collection}</small>
                  </span>
                </span>
                <span className="collection-item__icons">
                  {isSaved && <Bookmark size={14} aria-label="Saved" />}
                  {viewed.includes(artifact.id) ? <Check size={17} aria-label="Remembered" /> : <ArrowRight size={17} aria-hidden="true" />}
                </span>
              </button>
            )
          })}
        </div>
      ) : (
        <p className="collection-empty" role="status">
          No exhibits saved yet. Open any exhibit and select “Save discovery” to keep it in your personal list.
        </p>
      )}
      <ThematicDirectory />
    </>
  )
}

function TimelinePanel({ onCross2026 }: { onCross2026?: (fromYear: number, toYear: number) => void }) {
  return (
    <>
      <span className="modal-kicker">41 navigable years · 2006–2046</span>
      <DialogTitle className="modal-title clip-reveal">The living timeline</DialogTitle>
      <DialogDescription className="modal-description">
        Twenty-one documented years, ten in the making, ten imagined. Historical achievements and future scenarios share
        an architecture, never the same evidence label.
      </DialogDescription>
      <CylinderCarousel onCross2026={onCross2026} />
      <AnnualArchive stayInPanel onCross2026={onCross2026} />
    </>
  )
}

function GalleryPanel() {
  const selected = useMuseumStore((state) => state.selectedGallery)
  const surveyed = useMuseumStore((state) => state.surveyedGalleries)
  const survey = useMuseumStore((state) => state.surveyGallery)
  const travel = useMuseumStore((state) => state.travel)
  const openPanel = useMuseumStore((state) => state.openPanel)
  const room = roomById(selected ?? 'gallery-01')
  const isSurveyed = surveyed.includes(room.id)
  const index = galleryRooms.findIndex((item) => item.id === room.id)
  const slot = challengeSlots[index]

  return (
    <>
      <span className="modal-kicker">
        Challenge gallery 0{index + 1} · {slot?.status === 'awaiting-official-brief' ? 'Awaiting official brief' : 'Prelude'}
      </span>
      <DialogTitle className="modal-title">{room.title}</DialogTitle>
      <DialogDescription className="modal-description">{room.description}</DialogDescription>
      <div
        className={`threshold-visual ${isSurveyed ? 'is-restored' : ''}`}
        style={{ '--room-accent': room.accent } as React.CSSProperties}
        aria-hidden="true"
      >
        <span />
        <i />
        <b />
      </div>
      <div className="challenge-status">
        <strong>{isSurveyed ? 'The threshold remembers you.' : 'A prelude, not the challenge itself.'}</strong>
        <p>
          {isSurveyed
            ? 'This architectural doorway is reserved in your journey. Its official competition mechanic remains intentionally unbuilt until the competition brief is supplied.'
            : 'Restore this doorway to reserve its place in the shared museum narrative. Restoring a threshold does not claim completion of the missing competition challenge.'}
        </p>
      </div>

      {!isSurveyed && (
        <button type="button" className="button button--gold button--wide" onClick={() => survey(room.id)}>
          Restore the threshold
        </button>
      )}
      <div className="gallery-siblings" role="group" aria-label="Switch challenge gallery">
        {galleryRooms.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            className={item.id === room.id ? 'is-active' : ''}
            aria-current={item.id === room.id ? 'true' : undefined}
            onClick={() => {
              travel(item.id)
              openPanel('gallery', item.id)
            }}
          >
            0{idx + 1}
            {surveyed.includes(item.id) && <Check size={12} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <button type="button" className="button button--ghost button--wide" onClick={() => travel('hall')}>
        <ArrowLeft size={16} /> Return to Central Hall
      </button>
    </>
  )
}

function SettingsPanel({ onReplayWelcome }: { onReplayWelcome?: () => void }) {
  const [confirmReset, setConfirmReset] = useState(false)
  const reduced = useMuseumStore((state) => state.reducedMotion)
  const mode2d = useMuseumStore((state) => state.mode2d)
  const guided = useMuseumStore((state) => state.guided)
  const sound = useMuseumStore((state) => state.sound)
  const toggleReduced = useMuseumStore((state) => state.toggleReducedMotion)
  const toggle2d = useMuseumStore((state) => state.toggleMode2d)
  const toggleGuided = useMuseumStore((state) => state.toggleGuided)
  const toggleSound = useMuseumStore((state) => state.toggleSound)
  const reset = useMuseumStore((state) => state.resetProgress)
  const close = useMuseumStore((state) => state.closePanel)
  const { profile, setName, setEmblem, clearProfile } = useVisitorProfile()

  return (
    <>
      <span className="modal-kicker">Accessibility &amp; comfort</span>
      <DialogTitle className="modal-title">Visit preferences</DialogTitle>
      <DialogDescription className="modal-description">
        Tailor movement, audio, guidance, and visual mode without losing access to any exhibit or source.
      </DialogDescription>
      <div className="settings-list">
        <button type="button" role="switch" aria-checked={reduced} onClick={toggleReduced}>
          <span>
            <strong>Reduced motion</strong>
            <small>Instant camera cuts and still sculptures</small>
          </span>
          <i className={reduced ? 'is-on' : ''} aria-hidden="true" />
        </button>
        <button type="button" role="switch" aria-checked={guided} onClick={toggleGuided}>
          <span>
            <strong>Guided suggestions</strong>
            <small>A quiet prompt toward the next undiscovered memory</small>
          </span>
          <i className={guided ? 'is-on' : ''} aria-hidden="true" />
        </button>
        <button type="button" role="switch" aria-checked={sound} onClick={toggleSound}>
          <span>
            <strong>
              <Volume2 size={14} className="inline-icon" aria-hidden="true" /> Ambient sound
            </strong>
            <small>Subtle generative acoustic atmosphere (opt-in)</small>
          </span>
          <i className={sound ? 'is-on' : ''} aria-hidden="true" />
        </button>
        <button type="button" role="switch" aria-checked={mode2d} onClick={toggle2d}>
          <span>
            <strong>Accessible 2D museum</strong>
            <small>Complete exhibition, 41-year timeline, and sources without WebGL</small>
          </span>
          <i className={mode2d ? 'is-on' : ''} aria-hidden="true" />
        </button>
      </div>

      <section className="settings-personalize" aria-label="Optional visitor pass">
        <h3>Optional visitor pass</h3>
        <label className="visitor-field">
          <span>Display name (optional)</span>
          <input
            type="text"
            value={profile.name}
            maxLength={32}
            placeholder="e.g. Nadia, Archivist…"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <div className="emblem-picker" role="group" aria-label="Visitor emblem">
          {VISITOR_EMBLEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={profile.emblem === item.id ? 'is-active' : ''}
              aria-pressed={profile.emblem === item.id}
              onClick={() => setEmblem(item.id)}
            >
              <VisitorEmblemMark emblem={item.id} size={15} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <p className="storage-note">
        No account is required. Progress, saved discoveries, and preferences stay in this browser only.
      </p>
      {onReplayWelcome && (
        <button
          type="button"
          className="button button--ghost button--wide"
          onClick={() => {
            close()
            onReplayWelcome()
          }}
        >
          <Sparkles size={15} /> Revisit Welcome Portal
        </button>
      )}
      {!confirmReset ? (
        <button type="button" className="button button--danger button--wide" onClick={() => setConfirmReset(true)}>
          <RotateCcw size={16} /> Reset visit progress
        </button>
      ) : (
        <div className="reset-confirm" role="alertdialog" aria-label="Confirm visit reset">
          <p>Forget every discovered exhibit, restored threshold, and saved pass in this browser?</p>
          <div>
            <button
              type="button"
              className="button button--danger"
              onClick={() => {
                reset()
                clearProfile()
                close()
                onReplayWelcome?.()
              }}
            >
              Yes, reset
            </button>
            <button type="button" className="button button--ghost" onClick={() => setConfirmReset(false)}>
              Keep my visit
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export function ForumReflectionModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const openerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (open && document.activeElement instanceof HTMLElement) {
      openerRef.current = document.activeElement
    }
  }, [open])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="museum-modal museum-modal--forum"
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          if (openerRef.current && document.contains(openerRef.current)) {
            event.preventDefault()
            openerRef.current.focus()
          }
        }}
      >
        <CloseButton onClose={() => onOpenChange(false)} />
        <DialogTitle className="modal-title">The Forum of Possibilities</DialogTitle>
        <DialogDescription className="modal-description">
          Your restored memories, reserved challenge thresholds, and saved discoveries — reconstructed from your visit.
        </DialogDescription>
        <ForumReflectionContent onNavigate={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

export function MuseumPanels({
  onCross2026,
  onReplayWelcome,
}: {
  onCross2026?: (fromYear: number, toYear: number) => void
  onReplayWelcome?: () => void
}) {
  const panel = useMuseumStore((state) => state.panel)
  const close = useMuseumStore((state) => state.closePanel)
  const openerRef = useRef<HTMLElement | null>(null)
  const prevPanelRef = useRef(panel)

  useEffect(() => {
    if (prevPanelRef.current === null && panel !== null) {
      if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
        openerRef.current = document.activeElement
      }
    }
    prevPanelRef.current = panel
  }, [panel])

  return (
    <Dialog open={panel !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent
        className={`museum-modal museum-modal--${panel ?? 'none'}`}
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          const opener = openerRef.current
          if (opener && document.contains(opener) && !useMuseumStore.getState().selectedArtifact) {
            event.preventDefault()
            opener.focus()
          }
        }}
      >
        <CloseButton />
        {panel === 'map' && <MapPanel />}
        {panel === 'collection' && <CollectionPanel />}
        {panel === 'timeline' && <TimelinePanel onCross2026={onCross2026} />}
        {panel === 'gallery' && <GalleryPanel />}
        {panel === 'settings' && <SettingsPanel onReplayWelcome={onReplayWelcome} />}
      </DialogContent>
    </Dialog>
  )
}

export function ArtifactNotice({ onCross2026 }: { onCross2026?: (fromYear: number, toYear: number) => void }) {
  const selected = useMuseumStore((state) => state.selectedArtifact)
  const artifact = getArtifact(selected)
  return artifact ? <ArtifactNoticeContent key={artifact.id} artifact={artifact} onCross2026={onCross2026} /> : null
}

function ArtifactNoticeContent({
  artifact,
  onCross2026,
}: {
  artifact: Artifact
  onCross2026?: (fromYear: number, toYear: number) => void
}) {
  const close = useMuseumStore((state) => state.closeArtifact)
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const reducedMotion = useEffectiveReducedMotion()
  const { isSaved, toggleSavedArtifact } = useVisitorProfile()
  const [speaking, setSpeaking] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const asideRef = useRef<HTMLElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)

  const index = artifacts.findIndex((item) => item.id === artifact.id)
  const themeTitle = getExhibitThemeTitle(artifact.id)
  const saved = isSaved(artifact.id)

  // Signature Interaction 05 — Genie Scroll unfurl from the physical artifact side
  useEffect(() => {
    const el = asideRef.current
    if (!el || reducedMotion) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        {
          opacity: 0,
          clipPath: 'polygon(0% 34%, 0% 34%, 0% 62%, 0% 62%)',
          transformOrigin: 'left center',
          x: -26,
          scaleY: 0.86,
        },
        {
          opacity: 1,
          clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
          x: 0,
          scaleY: 1,
          duration: 0.52,
          ease: 'power3.out',
          clearProps: 'clipPath,transform',
        },
      )
    }, el)
    return () => ctx.revert()
  }, [artifact.id, reducedMotion])

  const handleClose = useCallback(() => {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
    close()
    window.requestAnimationFrame(() => {
      if (openerRef.current && document.contains(openerRef.current)) {
        openerRef.current.focus()
      }
    })
  }, [close])

  useEffect(() => {
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      openerRef.current = document.activeElement
    }
    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus({ preventScroll: true })
    }, 30)

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        handleClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
      window.speechSynthesis?.cancel()
    }
  }, [handleClose])

  const navigateSibling = (targetArtifact: Artifact) => {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
    const crossed =
      (artifact.year <= 2026 && targetArtifact.year >= 2027) ||
      (artifact.year >= 2027 && targetArtifact.year <= 2026)
    if (crossed) {
      onCross2026?.(artifact.year, targetArtifact.year)
    }
    openArtifact(targetArtifact.id)
  }

  const speak = () => {
    if (!('speechSynthesis' in window)) return
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const utterance = new SpeechSynthesisUtterance(
      `${artifact.title}. ${artifact.year}. ${artifact.evidenceStatus ?? 'Unresolved'}. ${artifact.story} Why it matters: ${artifact.impact}`,
    )
    utterance.rate = 0.94
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
    setSpeaking(true)
  }

  return (
    <aside
      ref={asideRef}
      className="artifact-notice genie-scroll"
      role="dialog"
      aria-modal="false"
      aria-labelledby="artifact-title"
    >
      <header className="artifact-notice__head">
        <div className="artifact-notice__meta">
          <span>{artifact.year}</span>
          <span>{themeTitle ?? artifact.collection}</span>
        </div>
        <div className="artifact-notice__head-actions">
          <button
            type="button"
            className={`icon-button artifact-notice__save ${saved ? 'is-saved' : ''}`}
            onClick={() => toggleSavedArtifact(artifact.id)}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from saved discoveries' : 'Save discovery'}
          >
            <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
          </button>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button artifact-notice__close"
            onClick={handleClose}
            aria-label="Close artifact notice"
          >
            <X size={19} />
          </button>
        </div>
      </header>

      <div className="artifact-notice__scroll">
        {artifact.speculative && (
          <div className="fiction-label" role="note">
            Speculative fiction · not a documented achievement
          </div>
        )}

        <h2 id="artifact-title" className="clip-reveal">{artifact.title}</h2>
        <p className="artifact-people">{artifact.people}</p>

        <ArtifactInspectionStage artifact={artifact} />

        <div className="artifact-notice__copy">
          <p className="artifact-notice__lead">{artifact.story}</p>
          <ExhibitEditorialContext artifact={artifact} />
          <h3>Why it matters</h3>
          <p>{artifact.impact}</p>
          <ExhibitEvidence artifact={artifact} />
        </div>
      </div>

      <footer className="artifact-notice__footer">
        {'speechSynthesis' in window && (
          <button type="button" className="listen-button" onClick={speak} aria-pressed={speaking}>
            <Headphones size={16} aria-hidden="true" />
            <span>{speaking ? 'Stop audio notice' : 'Listen to this notice'}</span>
            {speaking ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          </button>
        )}
        <div className="artifact-notice__nav">
          <button
            type="button"
            className="button button--ghost"
            disabled={index === 0}
            onClick={() => navigateSibling(artifacts[index - 1])}
          >
            <ArrowLeft size={16} /> Previous
          </button>
          <span aria-label={`Exhibit ${index + 1} of ${artifacts.length}`}>
            {index + 1} / {artifacts.length}
          </span>
          <button
            type="button"
            className="button button--ghost"
            disabled={index === artifacts.length - 1}
            onClick={() => navigateSibling(artifacts[index + 1])}
          >
            Next <ArrowRight size={16} />
          </button>
        </div>
      </footer>
    </aside>
  )
}
