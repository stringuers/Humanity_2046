import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Box,
  Check,
  Compass,
  Headphones,
  Home,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import { artifacts, getArtifact } from '@/data/artifacts'
import { challengeSlots } from '@/data/catalog'
import { galleryRooms, roomById, rooms } from '@/data/rooms'
import { useMemoryProgress, useMuseumStore } from '@/store/museumStore'
import { AnnualArchive } from './AnnualArchive'
import { ThematicDirectory } from './ThematicDirectory'
import { ExhibitEditorialContext, ExhibitEvidence } from './ExhibitEvidence'
import { getExhibitThemeTitle } from './evidenceMeta'
import { EvidenceStatusBadge, VisitorEmblemMark } from './EvidenceBadge'
import { ForumReflectionContent } from './ForumReflection'
import { VISITOR_EMBLEMS, useVisitorProfile } from './visitorProfile'

export function AccessibleMuseum() {
  const roomId = useMuseumStore((state) => state.room)
  const selected = useMuseumStore((state) => state.selectedArtifact)
  const viewed = useMuseumStore((state) => state.viewedArtifacts)
  const surveyed = useMuseumStore((state) => state.surveyedGalleries)
  const reducedMotion = useMuseumStore((state) => state.reducedMotion)
  const sound = useMuseumStore((state) => state.sound)
  const travel = useMuseumStore((state) => state.travel)
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const closeArtifact = useMuseumStore((state) => state.closeArtifact)
  const survey = useMuseumStore((state) => state.surveyGallery)
  const toggle2d = useMuseumStore((state) => state.toggleMode2d)
  const toggleReducedMotion = useMuseumStore((state) => state.toggleReducedMotion)
  const toggleSound = useMuseumStore((state) => state.toggleSound)
  const reset = useMuseumStore((state) => state.resetProgress)
  const { percent } = useMemoryProgress()
  const { profile, setName, setEmblem, isSaved, toggleSavedArtifact, clearProfile } = useVisitorProfile()

  const [collectionFilter, setCollectionFilter] = useState<'all' | 'history' | 'future' | 'saved'>('all')
  const [showPrefs, setShowPrefs] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [speaking, setSpeaking] = useState(false)

  const webglFailed = useMuseumStore((state) => state.webglFailed)
  const room = roomById(roomId)
  const artifact = getArtifact(selected)
  const artifactIndex = artifact ? artifacts.findIndex((item) => item.id === artifact.id) : -1

  useEffect(() => {
    return () => window.speechSynthesis?.cancel()
  }, [selected])

  const filteredArtifacts = artifacts.filter((item) => {
    if (collectionFilter === 'all') return true
    if (collectionFilter === 'saved') return profile.savedArtifacts.includes(item.id)
    return (collectionFilter === 'future') === item.speculative
  })

  const speakArtifact = () => {
    if (!artifact || !('speechSynthesis' in window)) return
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
    <div className="accessible-museum">
      {webglFailed && (
        <p className="webgl-notice" role="alert">
          Le musée en volume ne s’ouvre pas ici. Ce navigateur ne peut pas afficher la vue 3D. La collection, les années et les sources restent disponibles dans ce mode accessible.
        </p>
      )}
      <header className="accessible-header">
        <div className="accessible-header__inner">
          <button type="button" className="brand" onClick={() => travel('hall')} aria-label="Return to Central Hall">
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
                2D archive{profile.name ? ` · ${profile.name}` : ''}
              </small>
            </span>
            {profile.emblem !== 'none' && (
              <span className="brand__emblem" aria-hidden="true">
                <VisitorEmblemMark emblem={profile.emblem} size={15} />
              </span>
            )}
          </button>

          <div className="accessible-header__actions">
            <button
              type="button"
              className={`button button--ghost ${showPrefs ? 'is-active-ghost' : ''}`}
              aria-expanded={showPrefs}
              onClick={() => setShowPrefs((v) => !v)}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span>Preferences</span>
            </button>
            <button type="button" className="button button--primary" onClick={toggle2d}>
              <Box size={16} aria-hidden="true" />
              <span>Return to 3D</span>
            </button>
          </div>
        </div>
      </header>

      {showPrefs && (
        <section className="accessible-prefs" aria-label="Visit preferences">
          <div className="accessible-prefs__inner">
            <div className="accessible-prefs__switches">
              <button
                type="button"
                role="switch"
                aria-checked={reducedMotion}
                onClick={toggleReducedMotion}
              >
                <span>
                  <strong>Reduced motion</strong>
                  <small>Disable transitions and camera motion</small>
                </span>
                <i className={reducedMotion ? 'is-on' : ''} aria-hidden="true" />
              </button>
              <button type="button" role="switch" aria-checked={sound} onClick={toggleSound}>
                <span>
                  <strong>Ambient sound</strong>
                  <small>Opt-in acoustic atmosphere</small>
                </span>
                <i className={sound ? 'is-on' : ''} aria-hidden="true" />
              </button>
            </div>
            <div className="accessible-prefs__profile">
              <label className="visitor-field">
                <span>Optional visitor name (stored locally only)</span>
                <input
                  type="text"
                  value={profile.name}
                  maxLength={32}
                  placeholder="Optional name…"
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <div className="emblem-picker" role="group" aria-label="Optional visitor emblem">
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
            </div>
          </div>
        </section>
      )}

      <div className="accessible-nav-wrap">
        <nav className="accessible-nav" aria-label="Museum rooms">
          {rooms.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === roomId && !artifact ? 'is-active' : ''}
              aria-current={item.id === roomId && !artifact ? 'page' : undefined}
              onClick={() => travel(item.id)}
            >
              {item.shortTitle}
            </button>
          ))}
        </nav>
      </div>

      <div className="accessible-main">
        <div className="accessible-progress" aria-label={`Memory integrity ${percent} percent`}>
          <span>Memory integrity</span>
          <div aria-hidden="true">
            <i style={{ width: `${percent}%` }} />
          </div>
          <strong>{percent}%</strong>
        </div>

        {artifact ? (
          <article className="accessible-artifact">
            <div className="accessible-artifact__bar">
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  window.speechSynthesis?.cancel()
                  setSpeaking(false)
                  closeArtifact()
                }}
              >
                <ArrowLeft size={16} /> Back to the collection
              </button>
              <div className="accessible-artifact__tools">
                <button
                  type="button"
                  className={`button button--ghost button--compact ${isSaved(artifact.id) ? 'is-saved-btn' : ''}`}
                  aria-pressed={isSaved(artifact.id)}
                  onClick={() => toggleSavedArtifact(artifact.id)}
                >
                  <Bookmark size={15} fill={isSaved(artifact.id) ? 'currentColor' : 'none'} />
                  {isSaved(artifact.id) ? 'Saved discovery' : 'Save discovery'}
                </button>
                {'speechSynthesis' in window && (
                  <button
                    type="button"
                    className="button button--ghost button--compact"
                    aria-pressed={speaking}
                    onClick={speakArtifact}
                  >
                    <Headphones size={15} />
                    {speaking ? 'Stop audio' : 'Listen'}
                    {speaking ? <Pause size={14} /> : <Play size={14} />}
                  </button>
                )}
              </div>
            </div>

            <div className="artifact-notice__meta">
              <span>{artifact.year}</span>
              <span>{getExhibitThemeTitle(artifact.id) ?? artifact.collection}</span>
            </div>
            {artifact.speculative && (
              <div className="fiction-label" role="note">
                Speculative fiction · not a documented achievement
              </div>
            )}
            <h1>{artifact.title}</h1>
            <p className="artifact-people">{artifact.people}</p>
            <p className="accessible-artifact__lead">{artifact.story}</p>
            <ExhibitEditorialContext artifact={artifact} />
            <h2>Why it matters</h2>
            <p>{artifact.impact}</p>
            <ExhibitEvidence artifact={artifact} />

            <nav className="accessible-artifact__pager" aria-label="Adjacent exhibits">
              <button
                type="button"
                className="button button--ghost"
                disabled={artifactIndex <= 0}
                onClick={() => {
                  window.speechSynthesis?.cancel()
                  setSpeaking(false)
                  openArtifact(artifacts[artifactIndex - 1].id)
                }}
              >
                <ArrowLeft size={16} /> Previous exhibit
              </button>
              <span>
                {artifactIndex + 1} / {artifacts.length}
              </span>
              <button
                type="button"
                className="button button--ghost"
                disabled={artifactIndex >= artifacts.length - 1}
                onClick={() => {
                  window.speechSynthesis?.cancel()
                  setSpeaking(false)
                  openArtifact(artifacts[artifactIndex + 1].id)
                }}
              >
                Next exhibit <ArrowRight size={16} />
              </button>
            </nav>
          </article>
        ) : (
          <>
            <section className="accessible-room-title">
              <span>
                {room.id.startsWith('gallery')
                  ? 'Challenge prelude'
                  : room.id === 'forum'
                    ? 'The shared conclusion'
                    : 'HUMANITY 2046 · 2006–2046'}
              </span>
              <h1>{room.title}</h1>
              <p>
                {room.id === 'forum'
                  ? 'Every memory you recover returns light to the possibility tree. Review what you restored across the documented past, current horizon, and five reserved challenge thresholds.'
                  : room.description}
              </p>
            </section>

            {roomId === 'hall' && (
              <section className="accessible-section">
                <h2>The Living Museum of Humanity’s Achievements</h2>
                <p>
                  You have returned from 2046 with fading memories. Explore forty-one years of human effort — twenty-one
                  documented, ten in the making, and ten imagined. Every exhibit states its evidence classification,
                  primary sources, and honest limitations.
                </p>
                <div className="accessible-cta-row">
                  <button type="button" className="button button--gold" onClick={() => travel('collection')}>
                    Begin the Collection Walk <ArrowRight size={17} />
                  </button>
                  <button type="button" className="button button--ghost" onClick={() => travel('forum')}>
                    Visit the Forum of Possibilities <ArrowRight size={16} />
                  </button>
                </div>
                <ThematicDirectory />
              </section>
            )}

            {roomId === 'collection' && (
              <section className="accessible-section">
                <h2>The living timeline (2006–2046)</h2>
                <AnnualArchive stayInPanel />

                <div className="accessible-collection-head">
                  <h2>Curated exhibits in chronological order</h2>
                  <div className="segmented" role="group" aria-label="Filter curated exhibits">
                    {(['all', 'history', 'future', 'saved'] as const).map((value) => (
                      <button
                        key={value}
                        type="button"
                        className={collectionFilter === value ? 'is-active' : ''}
                        aria-pressed={collectionFilter === value}
                        onClick={() => setCollectionFilter(value)}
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
                </div>

                {filteredArtifacts.length > 0 ? (
                  <div className="accessible-artifacts">
                    {filteredArtifacts.map((item) => (
                      <button type="button" key={item.id} onClick={() => openArtifact(item.id)}>
                        <span className="accessible-artifacts__year">{item.year}</span>
                        <span className="accessible-artifacts__copy">
                          <strong>{item.title}</strong>
                          <span className="accessible-artifacts__meta">
                            <EvidenceStatusBadge status={item.evidenceStatus} compact />
                            <small>{item.collection}</small>
                          </span>
                        </span>
                        <span className="accessible-artifacts__state">
                          {isSaved(item.id) && <Bookmark size={15} aria-label="Saved" />}
                          {viewed.includes(item.id) ? (
                            <Check size={18} aria-label="Remembered" />
                          ) : (
                            <ArrowRight size={18} aria-hidden="true" />
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="collection-empty" role="status">
                    No saved exhibits yet. Open any exhibit and select “Save discovery” to bookmark it here.
                  </p>
                )}

                <ThematicDirectory />
              </section>
            )}

            {roomId.startsWith('gallery-') && (
              <section className="accessible-section">
                <div className="accessible-gallery-card">
                  <span className="modal-kicker">
                    Challenge slot{' '}
                    {String(galleryRooms.findIndex((item) => item.id === roomId) + 1).padStart(2, '0')} of{' '}
                    {challengeSlots.length} · Awaiting official brief
                  </span>
                  <h2>{surveyed.includes(roomId) ? 'Threshold restored' : 'An incomplete memory'}</h2>
                  <p>
                    This chamber is an architectural prelude and integration space, not a completed competition
                    challenge. Restoring the threshold reserves its place in your visit narrative; its official
                    interactive mechanic will be added once the official brief is provided.
                  </p>
                  <div className="accessible-cta-row">
                    {!surveyed.includes(roomId) && (
                      <button type="button" className="button button--gold" onClick={() => survey(roomId)}>
                        Restore the threshold
                      </button>
                    )}
                    <button type="button" className="button button--ghost" onClick={() => travel('hall')}>
                      <ArrowLeft size={16} /> Return to Central Hall
                    </button>
                  </div>
                </div>
              </section>
            )}

            {roomId === 'forum' && (
              <section className="accessible-section">
                <ForumReflectionContent />
              </section>
            )}
          </>
        )}
      </div>

      <footer className="accessible-footer">
        <div className="accessible-footer__inner">
          <span>
            <Compass size={15} aria-hidden="true" /> Click, tap, or use keyboard. No timed actions.
          </span>
          <span>
            <Home size={15} aria-hidden="true" /> No account needed. Visit data stays in this browser only.
          </span>
          {!confirmReset ? (
            <button type="button" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={14} aria-hidden="true" /> Reset visit
            </button>
          ) : (
            <div className="accessible-footer__confirm" role="alertdialog" aria-label="Confirm visit reset">
              <span>Reset all progress?</span>
              <button
                type="button"
                className="is-confirm"
                onClick={() => {
                  reset()
                  clearProfile()
                  setConfirmReset(false)
                }}
              >
                Confirm reset
              </button>
              <button type="button" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </footer>
    </div>
  )
}
