import { useState } from 'react'
import { ArrowRight, Bookmark, Check, Copy, Sparkles } from 'lucide-react'
import { artifacts } from '@/data/artifacts'
import { challengeSlots } from '@/data/catalog'
import { galleryRooms, roomById } from '@/data/rooms'
import { useMemoryProgress, useMuseumStore } from '@/store/museumStore'
import { EvidenceStatusBadge, VisitorEmblemMark } from './EvidenceBadge'
import { useVisitorProfile } from './visitorProfile'

export function ForumReflectionContent({ onNavigate }: { onNavigate?: () => void }) {
  const viewed = useMuseumStore((state) => state.viewedArtifacts)
  const surveyed = useMuseumStore((state) => state.surveyedGalleries)
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const travel = useMuseumStore((state) => state.travel)
  const openPanel = useMuseumStore((state) => state.openPanel)
  const { viewed: viewedCount, surveyed: surveyedCount, total, percent } = useMemoryProgress()
  const { profile } = useVisitorProfile()
  const [copied, setCopied] = useState(false)

  const documentedFound = artifacts.filter((a) => !a.speculative && viewed.includes(a.id)).length
  const documentedTotal = artifacts.filter((a) => !a.speculative).length
  const speculativeFound = artifacts.filter((a) => a.speculative && viewed.includes(a.id)).length
  const savedList = artifacts.filter((a) => profile.savedArtifacts.includes(a.id))

  const handleOpenArtifact = (id: string) => {
    onNavigate?.()
    openArtifact(id)
  }

  const handleOpenGallery = (roomId: (typeof galleryRooms)[number]['id']) => {
    onNavigate?.()
    travel(roomId)
    openPanel('gallery', roomId)
  }

  const copySummary = async () => {
    const visitorLine = profile.name ? `Visitor: ${profile.name}` : 'Visitor from 2046'
    const lines = [
      `HUMANITY 2046 — Visit Reflection`,
      `${visitorLine} · Memory integrity: ${percent}% (${total}/11)`,
      `Collection memories restored: ${viewedCount}/${artifacts.length} (${documentedFound} documented, ${speculativeFound} speculative)`,
      `Challenge thresholds reserved: ${surveyedCount}/${challengeSlots.length} (official challenge briefs pending)`,
      '',
      'Restored exhibits:',
      ...(viewed.length
        ? artifacts
            .filter((a) => viewed.includes(a.id))
            .map((a) => `- ${a.year} · ${a.title} [${a.evidenceStatus ?? 'UNRESOLVED'}]`)
        : ['- None explored yet']),
      ...(savedList.length
        ? ['', 'Saved discoveries:', ...savedList.map((a) => `- ${a.year} · ${a.title}`)]
        : []),
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="forum-reflection">
      <div className="forum-reflection__banner">
        <div className="forum-reflection__identity">
          <span className="forum-reflection__kicker">
            <Sparkles size={13} aria-hidden="true" /> Forum of Possibilities · Constellation Ledger
          </span>
          {profile.name && (
            <span className="forum-reflection__visitor">
              <VisitorEmblemMark emblem={profile.emblem} size={15} />
              <span>{profile.name}</span>
            </span>
          )}
        </div>
        <div className="forum-reflection__meter">
          <div className="forum-reflection__score">
            <strong>{percent}%</strong>
            <span>Memory integrity</span>
          </div>
          <div className="forum-reflection__stats">
            <div className="forum-reflection__track" aria-hidden="true">
              <i style={{ width: `${percent}%` }} />
            </div>
            <p>
              You have remembered <strong>{viewedCount} of {artifacts.length}</strong> collection objects (
              {documentedFound}/{documentedTotal} documented, {speculativeFound}/1 speculative) and restored{' '}
              <strong>{surveyedCount} of {challengeSlots.length}</strong> gallery thresholds.
            </p>
          </div>
        </div>
      </div>

      <blockquote className="forum-reflection__narrative">
        <p>
          You came here losing memories of 2046. Everything you passed divides into three kinds of light: the steady
          glow of what is documented, the work underway now, and the unwritten horizon beyond 2036.
        </p>
        <footer>
          History proves what cooperation can do. The next exhibit in this museum is not ours to design — it is yours.
        </footer>
      </blockquote>

      <section className="forum-reflection__group" aria-label="Restored collection memories">
        <div className="forum-reflection__group-head">
          <h3>Collection memories</h3>
          <span>{viewedCount} / {artifacts.length} restored</span>
        </div>
        <div className="constellation-list">
          {artifacts.map((item) => {
            const found = viewed.includes(item.id)
            const saved = profile.savedArtifacts.includes(item.id)
            return (
              <button
                key={item.id}
                type="button"
                className={`constellation-node ${found ? 'is-found' : ''}`}
                onClick={() => handleOpenArtifact(item.id)}
              >
                <span className="constellation-node__year">{item.year}</span>
                <span className="constellation-node__copy">
                  <strong>{item.title}</strong>
                  <EvidenceStatusBadge status={item.evidenceStatus} compact />
                </span>
                <span className="constellation-node__state">
                  {saved && <Bookmark size={14} aria-label="Saved discovery" />}
                  {found ? <Check size={15} aria-label="Remembered" /> : <ArrowRight size={15} aria-hidden="true" />}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="forum-reflection__group" aria-label="Reserved challenge thresholds">
        <div className="forum-reflection__group-head">
          <h3>Challenge gallery thresholds</h3>
          <span>{surveyedCount} / {challengeSlots.length} reserved</span>
        </div>
        <p className="forum-reflection__note">
          These five architectural thresholds reserve space for official competition challenges. Restoring a threshold
          records narrative progress without claiming competition challenge completion.
        </p>
        <div className="constellation-thresholds">
          {challengeSlots.map((slot, index) => {
            const room = roomById(slot.roomId)
            const isRestored = surveyed.includes(slot.roomId)
            return (
              <button
                key={slot.id}
                type="button"
                className={`threshold-chip ${isRestored ? 'is-restored' : ''}`}
                onClick={() => handleOpenGallery(slot.roomId)}
              >
                <span className="threshold-chip__num">0{index + 1}</span>
                <span className="threshold-chip__body">
                  <strong>{room.title}</strong>
                  <small>{isRestored ? 'Threshold reserved · brief pending' : 'Unvisited prelude'}</small>
                </span>
                {isRestored ? <Check size={14} aria-hidden="true" /> : <ArrowRight size={14} aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </section>

      {savedList.length > 0 && (
        <section className="forum-reflection__group" aria-label="Saved discoveries">
          <div className="forum-reflection__group-head">
            <h3>Saved discoveries</h3>
            <span>{savedList.length} bookmarked</span>
          </div>
          <div className="saved-pills">
            {savedList.map((item) => (
              <button
                key={item.id}
                type="button"
                className="saved-pill"
                onClick={() => handleOpenArtifact(item.id)}
              >
                <Bookmark size={13} aria-hidden="true" />
                <span>{item.year} · {item.title}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="forum-reflection__actions">
        {'clipboard' in navigator && (
          <button type="button" className="button button--ghost" onClick={copySummary}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Reflection summary copied' : 'Copy reflection summary'}
          </button>
        )}
      </div>
    </div>
  )
}
