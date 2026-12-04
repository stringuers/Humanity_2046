import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  ArrowRight,
  CalendarRange,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Home,
  Info,
  LibraryBig,
  LoaderCircle,
  Map,
  Settings2,
  Sparkles,
  UserRound,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { artifacts } from '@/data/artifacts'
import { galleryRooms, roomById } from '@/data/rooms'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'
import { useMemoryProgress, useMuseumStore } from '@/store/museumStore'
import { useWorldStore } from '@/world/worldStore'
import type { EntryMode } from '@/world/worldContract'
import { ArtifactNotice, ForumReflectionModal, MuseumPanels } from './MuseumPanels'
import { AnnualSelection } from './AnnualArchive'
import { VisitorEmblemMark } from './EvidenceBadge'
import { HyperspaceTransition, type HyperspaceEvent } from './HyperspaceTransition'
import { LiquidCursorReveal } from './LiquidCursorReveal'
import { VISITOR_EMBLEMS, useVisitorProfile } from './visitorProfile'

function MuseumHeader() {
  const entered = useMuseumStore((state) => state.entered)
  const roomId = useMuseumStore((state) => state.room)
  const selectedYear = useMuseumStore((state) => state.selectedYear)
  const panel = useMuseumStore((state) => state.panel)
  const openPanel = useMuseumStore((state) => state.openPanel)
  const travel = useMuseumStore((state) => state.travel)
  const guided = useMuseumStore((state) => state.guided)
  const toggleGuided = useMuseumStore((state) => state.toggleGuided)
  const sound = useMuseumStore((state) => state.sound)
  const toggleSound = useMuseumStore((state) => state.toggleSound)
  const ready = useMuseumStore((state) => state.sceneReady)
  const { percent } = useMemoryProgress()
  const { profile } = useVisitorProfile()
  const room = roomById(roomId)

  const chronologicalReadout = selectedYear !== null ? String(selectedYear) : '2006–2046'
  if (entered && roomId === 'collection') return null

  return (
    <header className={`museum-header museum-header--minimal ${entered ? 'is-entered' : 'is-prelude'}`}>
        <button type="button" className="brand brand--minimal" onClick={() => travel('hall')} aria-label="Retourner au hall">
        <span className="brand__mark" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="brand__text">
          <strong>
            HUMANITY <em>2046</em>
          </strong>
          <small>
            {ready ? (room.id === 'collection' ? 'Open Space' : room.id === 'hall' ? 'Hall' : room.shortTitle) : 'Ouverture de l’espace'}
            <span className="brand__chrono"> · {chronologicalReadout}</span>
            {profile.name ? ` · ${profile.name}` : ''}
          </small>
        </span>
        {profile.emblem !== 'none' && (
          <span className="brand__emblem" aria-hidden="true">
            <VisitorEmblemMark emblem={profile.emblem} size={15} />
          </span>
        )}
      </button>

      <button
        type="button"
        className="integrity-pill integrity-pill--minimal"
        onClick={() => openPanel('timeline')}
        aria-label={`Mémoire retrouvée ${percent} pour cent ; ouvrir la chronologie 2006 à 2046`}
      >
        <span className="integrity-pill__ring" style={{ '--progress': `${percent * 3.6}deg` } as React.CSSProperties}>
          <i>{percent}</i>
        </span>
        <span className="integrity-pill__copy">
          <strong>Mémoire</strong>
          <small>{chronologicalReadout}</small>
        </span>
      </button>

      <nav className="museum-tools museum-tools--minimal" aria-label="Outils du musée">
        <button
          type="button"
          className={panel === 'map' ? 'is-active' : ''}
          onClick={() => openPanel('map')}
          aria-label="Carte"
        >
          <Map size={17} aria-hidden="true" />
          <span>Carte</span>
        </button>
        <button
          type="button"
          className={panel === 'timeline' ? 'is-active' : ''}
          onClick={() => openPanel('timeline')}
          aria-label="Chronologie"
        >
          <CalendarRange size={17} aria-hidden="true" />
          <span>Années</span>
        </button>
        <button
          type="button"
          className={panel === 'collection' ? 'is-active' : ''}
          onClick={() => openPanel('collection')}
          aria-label="Collection"
        >
          <LibraryBig size={17} aria-hidden="true" />
          <span>Collection</span>
        </button>
        <button
          type="button"
          className={guided ? 'is-active' : ''}
          onClick={toggleGuided}
          aria-label="Parcours guidé"
          aria-pressed={guided}
        >
          <Compass size={17} aria-hidden="true" />
          <span>Guidé</span>
        </button>
        <button
          type="button"
          className={sound ? 'is-active' : ''}
          onClick={toggleSound}
          aria-pressed={sound}
          aria-label={sound ? 'Couper le son d’ambiance' : 'Activer le son d’ambiance'}
        >
          {sound ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
          <span>Son</span>
        </button>
        <button
          type="button"
          className={panel === 'settings' ? 'is-active' : ''}
          onClick={() => openPanel('settings')}
          aria-label="Préférences de visite"
        >
          <Settings2 size={17} aria-hidden="true" />
          <span>Accès</span>
        </button>
      </nav>
    </header>
  )
}

function Welcome({
  forceOpen,
  onBeginFlythrough,
}: {
  forceOpen: boolean
  onBeginFlythrough: (after?: () => void) => void
}) {
  const entered = useMuseumStore((state) => state.entered)
  const travel = useMuseumStore((state) => state.travel)
  const setMode2d = useMuseumStore((state) => state.setMode2d)
  const beginVisit = (mode: EntryMode) => {
    useWorldStore.getState().setEntryMode(mode)
    travel('collection')
    onBeginFlythrough()
  }
  const reducedMotion = useMuseumStore((state) => state.reducedMotion)
  const toggleReducedMotion = useMuseumStore((state) => state.toggleReducedMotion)
  const { profile, setName, setEmblem } = useVisitorProfile()
  const [showPersonalize, setShowPersonalize] = useState(false)
  const [veilCleared, setVeilCleared] = useState(false)
  const [pulseSignal, setPulseSignal] = useState(0)

  if (entered && !forceOpen) return null

  return (
    <div className="welcome-stage welcome-stage--liquid">
      <LiquidCursorReveal pulseSignal={pulseSignal} cleared={veilCleared} />
      <div className="welcome-frame" aria-hidden="true" />

      <div className="welcome-coordinates" aria-hidden="true">
        <span>2006</span>
        <span>2012</span>
        <span>2015</span>
        <span>2016</span>
        <span>2022</span>
        <span>2026 · HORIZON</span>
        <span>2035</span>
        <span>2046</span>
      </div>

      <section
        className="welcome-card welcome-card--editorial"
        aria-labelledby="welcome-title"
        onFocus={() => setPulseSignal((n) => n + 1)}
      >
        <div className="welcome-card__eyebrow">
          <span className="welcome-card__span">2006 — 2046</span>
          <span className="welcome-card__rule" aria-hidden="true" />
          <span className="welcome-card__kicker">Musée de l’Humanité</span>
        </div>

        <h1 id="welcome-title" className="clip-reveal clip-reveal--hero">
          HUMANITY <em>2046</em>
        </h1>

        <p className="welcome-card__story">
          Quarante ans d’ingéniosité humaine. Explorez les grandes avancées de l’humanité, de 2006 à 2046.
          Le passé est documenté. L’avenir reste un scénario. Marchez pour reconstruire la mémoire collective.
        </p>

        <div className="welcome-card__actions">
          <button
            type="button"
            className="button button--gold"
            onClick={() => beginVisit('libre')}
          >
            Entrer dans le musée <ArrowRight size={17} />
          </button>
          <button
            type="button"
            className="button button--outline-light"
            onClick={() => beginVisit('chronologique')}
          >
            <CalendarRange size={16} aria-hidden="true" /> Parcours chronologique
          </button>
        </div>

        <div className="welcome-card__alt">
          <button type="button" className="welcome-2d-btn" onClick={() => setMode2d(true)}>
            <span>Mode accessible</span>
            <small>Les mêmes années, sources et défis, sans WebGL</small>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="welcome-utilities">
          <button
            type="button"
            className="welcome-personalize__toggle"
            aria-expanded={showPersonalize}
            onClick={() => setShowPersonalize((v) => !v)}
          >
            <UserRound size={14} aria-hidden="true" />
            <span>
              {profile.name
                ? `Laissez-passer : ${profile.name}`
                : 'Personnaliser la visite (facultatif)'}
            </span>
            {showPersonalize ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          <button
            type="button"
            className="welcome-veil-toggle"
            aria-pressed={veilCleared}
            onClick={() => setVeilCleared((v) => !v)}
          >
            <Eye size={14} aria-hidden="true" />
            <span>{veilCleared ? 'Rétablir le voile' : 'Écarter le voile'}</span>
          </button>
        </div>

        {showPersonalize && (
          <div className="welcome-personalize__body">
            <label className="visitor-field visitor-field--dark">
              <span>Nom affiché (enregistré uniquement sur cet appareil)</span>
              <input
                type="text"
                value={profile.name}
                maxLength={32}
                placeholder="Nom facultatif…"
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <div className="emblem-picker emblem-picker--dark" role="group" aria-label="Emblème facultatif">
              {VISITOR_EMBLEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={profile.emblem === item.id ? 'is-active' : ''}
                  aria-pressed={profile.emblem === item.id}
                  onClick={() => setEmblem(item.id)}
                >
                  <VisitorEmblemMark emblem={item.id} size={14} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={reducedMotion}
              className="welcome-motion-toggle"
              onClick={toggleReducedMotion}
            >
              <span>Moins de mouvement</span>
              <strong>{reducedMotion ? 'On' : 'Off'}</strong>
            </button>
          </div>
        )}

        <span className="welcome-card__hint">
          Aucun compte. Exploration libre : départ en 2026. Parcours chronologique : depuis la première année construite. Balayez l’écran pour écarter le voile.
        </span>
      </section>
    </div>
  )
}

// Signature Interaction 02 — Skippable Cinematic Entrance Portal Flythrough
function FlythroughOverlay({
  active,
  onSkip,
}: {
  active: boolean
  onSkip: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!active || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.flythrough-gate--left',
        { xPercent: 0 },
        { xPercent: -102, duration: 1.15, ease: 'power3.inOut' },
      )
      gsap.fromTo(
        '.flythrough-gate--right',
        { xPercent: 0 },
        { xPercent: 102, duration: 1.15, ease: 'power3.inOut' },
      )
      gsap.fromTo(
        '.flythrough-ring',
        { scale: 0.72, opacity: 0.9 },
        { scale: 2.35, opacity: 0, duration: 1.15, ease: 'power2.inOut' },
      )
    }, ref)

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === ' ') {
        onSkip()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      ctx.revert()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [active, onSkip])

  if (!active) return null

  return (
    <div ref={ref} className="flythrough-overlay" role="status" aria-live="polite">
      <div className="flythrough-gate flythrough-gate--left" aria-hidden="true" />
      <div className="flythrough-gate flythrough-gate--right" aria-hidden="true" />
      <div className="flythrough-ring" aria-hidden="true" />
      <div className="flythrough-caption">
        <span>Entering Central Hall · 2006–2046</span>
        <button type="button" className="button button--outline-light button--compact" onClick={onSkip}>
          Skip intro
        </button>
      </div>
    </div>
  )
}

const walkLegacy = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('walk') === 'legacy'

function RoomIntroduction({ onOpenForumReflection }: { onOpenForumReflection: () => void }) {
  const entered = useMuseumStore((state) => state.entered)
  const roomId = useMuseumStore((state) => state.room)
  const selectedArtifact = useMuseumStore((state) => state.selectedArtifact)
  const selectedYear = useMuseumStore((state) => state.selectedYear)
  const travel = useMuseumStore((state) => state.travel)
  const openPanel = useMuseumStore((state) => state.openPanel)
  const { viewed, surveyed } = useMemoryProgress()
  const [expanded, setExpanded] = useState(false)

  if (!entered || selectedArtifact) return null
  const room = roomById(roomId)
  const isGallery = room.id.startsWith('gallery')
  const showAnnualSelection = selectedYear !== null && room.id === 'collection'
  // In the walkable open space the world HUD carries location; only the annual archive card remains.
  if (room.id === 'collection' && !showAnnualSelection && !walkLegacy) return null

  return (
    <section
      className={`room-intro room-intro--cinematic ${showAnnualSelection ? 'is-annual' : ''}`}
      key={room.id}
      aria-label={`Lieu actuel : ${room.id === 'hall' ? 'le hall' : room.id === 'collection' ? 'l’Open Space' : room.title}`}
    >
      <div className="room-intro__top">
        <span className="room-intro__kicker">
          {isGallery
            ? 'Prélude de défi'
            : room.id === 'forum'
              ? 'La conclusion partagée'
              : room.id === 'collection'
                ? 'Archive chronologique · 2006–2046'
                : 'Musée de l’Humanité'}
        </span>
        {!showAnnualSelection && (
          <button
            type="button"
            className="room-intro__note-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            <Info size={13} aria-hidden="true" />
            <span>{expanded ? 'Masquer la note' : 'Note du musée'}</span>
          </button>
        )}
      </div>

      <h1 className="clip-reveal">{showAnnualSelection ? 'L’archive annuelle' : room.id === 'hall' ? 'Le hall' : room.id === 'collection' ? 'Open Space' : room.title}</h1>

      {showAnnualSelection ? (
        <AnnualSelection />
      ) : (
        expanded && (
          <p className="room-intro__desc">
            {room.id === 'forum'
              ? `Every memory you recover returns light to the possibility tree. You have restored ${viewed} of 6 collection memories and reserved ${surveyed} of 5 gallery thresholds.`
              : room.description}
          </p>
        )
      )}

      <div className="room-intro__actions room-intro__actions--inline">
        {room.id === 'hall' && (
          <>
            <button type="button" className="button button--gold room-cta" onClick={() => travel('collection')}>
              Entrer dans l’Open Space <ArrowRight size={16} />
            </button>
            <button type="button" className="button button--outline-light" onClick={() => openPanel('timeline')}>
              Anneau des 41 années <ArrowRight size={15} />
            </button>
          </>
        )}
        {room.id === 'collection' && (
          <>
            <button type="button" className="button button--gold room-cta" onClick={() => openPanel('timeline')}>
              Explore all 41 years <ArrowRight size={16} />
            </button>
            <button type="button" className="button button--outline-light" onClick={() => openPanel('collection')}>
              Exhibits &amp; 10 themes <ArrowRight size={15} />
            </button>
          </>
        )}
        {isGallery && (
          <button
            type="button"
            className="button button--gold room-cta"
            onClick={() => openPanel('gallery', room.id)}
          >
            Approach the incomplete memory <ArrowRight size={16} />
          </button>
        )}
        {room.id === 'forum' && (
          <>
            <button type="button" className="button button--gold room-cta" onClick={onOpenForumReflection}>
              <Sparkles size={16} aria-hidden="true" /> Reflect on your journey <ArrowRight size={16} />
            </button>
            <button type="button" className="button button--outline-light" onClick={() => openPanel('timeline')}>
              Revisit 2006–2046 <ArrowRight size={15} />
            </button>
          </>
        )}
      </div>
    </section>
  )
}

function GuidedSuggestion({ onOpenForumReflection }: { onOpenForumReflection: () => void }) {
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
    return (
      <button type="button" className="guided-next" onClick={() => openArtifact(nextArtifact.id)}>
        <Compass size={16} aria-hidden="true" />
        <span>Suggested next</span>
        <strong>{nextArtifact.title}</strong>
        <ArrowRight size={16} aria-hidden="true" />
      </button>
    )
  }
  if (nextGallery) {
    return (
      <button
        type="button"
        className="guided-next"
        onClick={() => {
          travel(nextGallery.id)
          openPanel('gallery', nextGallery.id)
        }}
      >
        <Compass size={16} aria-hidden="true" />
        <span>Suggested next</span>
        <strong>{nextGallery.shortTitle}</strong>
        <ArrowRight size={16} aria-hidden="true" />
      </button>
    )
  }
  if (roomId !== 'forum') {
    return (
      <button type="button" className="guided-next" onClick={() => travel('forum')}>
        <Compass size={16} aria-hidden="true" />
        <span>Your constellation is complete</span>
        <strong>Visit the Forum</strong>
        <ArrowRight size={16} aria-hidden="true" />
      </button>
    )
  }
  return (
    <button type="button" className="guided-next" onClick={onOpenForumReflection}>
      <Sparkles size={16} aria-hidden="true" />
      <span>Constellation complete</span>
      <strong>Open Forum reflection</strong>
      <ArrowRight size={16} aria-hidden="true" />
    </button>
  )
}

function ReturnControl() {
  const room = useMuseumStore((state) => state.room)
  const entered = useMuseumStore((state) => state.entered)
  const selected = useMuseumStore((state) => state.selectedArtifact)
  const travel = useMuseumStore((state) => state.travel)
  if (!entered || room === 'hall' || room === 'collection' || selected) return null
  return (
    <button type="button" className="return-hall" onClick={() => travel('hall')}>
      <Home size={16} aria-hidden="true" /> Hall
    </button>
  )
}

function SceneLoading() {
  const ready = useMuseumStore((state) => state.sceneReady)
  if (ready) return null
  return (
    <div className="scene-loading" role="status" aria-live="polite">
      <LoaderCircle size={14} aria-hidden="true" /> Préparation de l’architecture
    </div>
  )
}

export function MuseumInterface() {
  const setEntered = useMuseumStore((state) => state.setEntered)
  const reducedMotion = useEffectiveReducedMotion()
  const [forumReflectionOpen, setForumReflectionOpen] = useState(false)
  const [replayWelcome, setReplayWelcome] = useState(false)
  const [flythroughActive, setFlythroughActive] = useState(false)
  const [crossing, setCrossing] = useState<HyperspaceEvent | null>(null)
  const flythroughTimerRef = useRef<number | null>(null)
  const flythroughAfterRef = useRef<(() => void) | null>(null)

  const finishFlythrough = useCallback(() => {
    if (flythroughTimerRef.current !== null) {
      window.clearTimeout(flythroughTimerRef.current)
      flythroughTimerRef.current = null
    }
    setFlythroughActive(false)
    const after = flythroughAfterRef.current
    flythroughAfterRef.current = null
    after?.()
  }, [])

  const beginFlythrough = useCallback(
    (after?: () => void) => {
      setReplayWelcome(false)
      setEntered()
      if (reducedMotion) {
        after?.()
        return
      }
      flythroughAfterRef.current = after ?? null
      setFlythroughActive(true)
      flythroughTimerRef.current = window.setTimeout(() => {
        finishFlythrough()
      }, 1180)
    },
    [setEntered, reducedMotion, finishFlythrough],
  )

  useEffect(() => {
    return () => {
      if (flythroughTimerRef.current !== null) {
        window.clearTimeout(flythroughTimerRef.current)
      }
    }
  }, [])

  const triggerCross2026 = useCallback((fromYear: number, toYear: number) => {
    setCrossing({
      fromYear,
      toYear,
      direction: toYear >= 2027 ? 'future' : 'history',
      key: Date.now(),
    })
  }, [])

  return (
    <div className="museum-interface">
      <MuseumHeader />
      <Welcome forceOpen={replayWelcome} onBeginFlythrough={beginFlythrough} />
      <FlythroughOverlay active={flythroughActive} onSkip={finishFlythrough} />
      {!replayWelcome && (
        <>
          <RoomIntroduction onOpenForumReflection={() => setForumReflectionOpen(true)} />
          <GuidedSuggestion onOpenForumReflection={() => setForumReflectionOpen(true)} />
          <ReturnControl />
        </>
      )}
      <ArtifactNotice onCross2026={triggerCross2026} />
      <MuseumPanels onCross2026={triggerCross2026} onReplayWelcome={() => setReplayWelcome(true)} />
      <ForumReflectionModal open={forumReflectionOpen} onOpenChange={setForumReflectionOpen} />
      <HyperspaceTransition crossing={crossing} onDone={() => setCrossing(null)} />
      <SceneLoading />
    </div>
  )
}
