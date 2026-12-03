import { ArrowRight, Check } from 'lucide-react'
import { thematicCollections } from '@/data/catalog'
import { getArtifact } from '@/data/artifacts'
import { useMuseumStore } from '@/store/museumStore'
import { EvidenceStatusBadge } from './EvidenceBadge'

const THEME_SUBTITLES: Record<string, string> = {
  health: 'The Human Repair Project',
  ai: 'Human + Machine',
  'water-food': 'The Blue-Green Revolution',
  climate: 'The Planetary Restoration Mission',
  'energy-materials': 'Powering Tomorrow',
  space: 'Beyond the Blue Planet',
  cities: 'The Living City',
  education: 'Knowledge Without Barriers',
  cooperation: 'The Greatest Human Invention',
  culture: 'The Human Imagination',
}

export function ThematicDirectory() {
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const viewed = useMuseumStore((state) => state.viewedArtifacts)

  const populatedCount = thematicCollections.filter((c) => c.artifactIds.length > 0).length

  return (
    <section className="thematic-directory" aria-labelledby="thematic-directory-title">
      <div className="thematic-directory__head">
        <div>
          <span className="modal-kicker">Ten thematic collections</span>
          <h2 id="thematic-directory-title">Explore humanity by discipline</h2>
        </div>
        <span className="thematic-directory__count">
          {populatedCount} active · {thematicCollections.length - populatedCount} upcoming
        </span>
      </div>
      <p>
        Every exhibit connects across ten fields of human progress. Dedicated spatial galleries expand incrementally as
        verified research is integrated.
      </p>
      <div className="thematic-list">
        {thematicCollections.map((collection, idx) => {
          const hasExhibits = collection.artifactIds.length > 0
          const subtitle = THEME_SUBTITLES[collection.id]
          return (
            <details
              key={collection.id}
              className={`thematic-item ${hasExhibits ? 'has-exhibits' : 'is-upcoming'}`}
              open={hasExhibits && idx === 0}
            >
              <summary>
                <span className="thematic-item__index" aria-hidden="true">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="thematic-item__title">
                  <strong>{collection.title}</strong>
                  {subtitle && <small>{subtitle}</small>}
                </span>
                <span className={`thematic-item__pill ${hasExhibits ? 'is-active' : ''}`}>
                  {hasExhibits
                    ? `${collection.artifactIds.length} exhibit${collection.artifactIds.length === 1 ? '' : 's'}`
                    : 'Awaiting exhibits'}
                </span>
              </summary>
              <div className="thematic-item__body">
                {hasExhibits ? (
                  collection.artifactIds.map((id) => {
                    const artifact = getArtifact(id)
                    if (!artifact) return null
                    const isViewed = viewed.includes(id)
                    return (
                      <button
                        type="button"
                        className="thematic-exhibit-link"
                        key={id}
                        onClick={() => openArtifact(id)}
                      >
                        <span className="thematic-exhibit-link__year">{artifact.year}</span>
                        <span className="thematic-exhibit-link__copy">
                          <strong>{artifact.title}</strong>
                          <EvidenceStatusBadge status={artifact.evidenceStatus} compact />
                        </span>
                        {isViewed ? (
                          <Check size={16} aria-label="Remembered" />
                        ) : (
                          <ArrowRight size={16} aria-hidden="true" />
                        )}
                      </button>
                    )
                  })
                ) : (
                  <p className="thematic-item__empty">
                    No exhibit is published in this thematic wing yet. Browse an active collection or inspect the
                    41-year timeline.
                  </p>
                )}
              </div>
            </details>
          )
        })}
      </div>
    </section>
  )
}
