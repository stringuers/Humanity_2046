import { useId, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { annualMarkers } from '@/data/catalog'
import { artifacts, getArtifact } from '@/data/artifacts'
import { useMuseumStore } from '@/store/museumStore'
import type { TimelineZone } from '@/types/museum'
import { EvidenceStatusBadge } from './EvidenceBadge'
import { EVIDENCE_META } from './evidenceMeta'

interface ZoneMeta {
  id: TimelineZone
  range: string
  title: string
  countLabel: string
  description: string
  transitionNote?: string
  motifClass: string
}

const ZONES: ZoneMeta[] = [
  {
    id: 'documented-period',
    range: '2006–2026',
    title: 'The documented era',
    countLabel: '21 years',
    description: 'Historical events and milestones supported by verifiable evidence and primary sources.',
    motifClass: 'annual-zone--documented',
  },
  {
    id: 'research-and-scenarios',
    range: '2027–2036',
    title: 'Research trajectories & scenarios',
    countLabel: '10 years',
    description: 'Work underway and plausible horizons — corridors of possibility, never guaranteed outcomes.',
    transitionNote: 'Here the historical record ends and work-in-progress begins. Dates ahead are horizons, not appointments.',
    motifClass: 'annual-zone--research',
  },
  {
    id: 'speculative-horizon',
    range: '2037–2046',
    title: 'Possible futures',
    countLabel: '10 years',
    description: 'Explicitly speculative scenarios framed as open questions for collective reflection.',
    transitionNote: 'Beyond 2036, evidence thins into intention. Treat speculative entries as questions the museum asks back.',
    motifClass: 'annual-zone--speculative',
  },
]

function nearestExhibitYears(year: number) {
  const exhibitYears = [...new Set(artifacts.map((item) => item.year))].sort((a, b) => a - b)
  const prev = [...exhibitYears].reverse().find((y) => y < year) ?? null
  const next = exhibitYears.find((y) => y > year) ?? null
  return { prev, next }
}

export function AnnualArchive({
  stayInPanel = false,
  onCross2026,
}: {
  stayInPanel?: boolean
  onCross2026?: (fromYear: number, toYear: number) => void
}) {
  const selectedYear = useMuseumStore((state) => state.selectedYear)
  const viewed = useMuseumStore((state) => state.viewedArtifacts)
  const selectYear = useMuseumStore((state) => state.selectYear)
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const [zoneFilter, setZoneFilter] = useState<'all' | TimelineZone>('all')
  const [curatedOnly, setCuratedOnly] = useState(false)
  const [previewYear, setPreviewYear] = useState<number | null>(selectedYear)
  const sectionId = useId()

  const activeYear = previewYear ?? selectedYear
  const visibleZones = zoneFilter === 'all' ? ZONES : ZONES.filter((z) => z.id === zoneFilter)

  const handleYearSelect = (year: number) => {
    const prev = activeYear ?? 2022
    const crossed = (prev <= 2026 && year >= 2027) || (prev >= 2027 && year <= 2026)
    if (crossed) {
      onCross2026?.(prev, year)
    }
    setPreviewYear(year)
    if (!stayInPanel) {
      selectYear(year)
    }
  }

  return (
    <div className="annual-archive timeline-list">
      <div className="timeline-controls" role="region" aria-label="Filter chronological archive">
        <div className="timeline-zone-tabs" role="group" aria-label="Chronological zones">
          <button
            type="button"
            className={zoneFilter === 'all' ? 'is-active' : ''}
            aria-pressed={zoneFilter === 'all'}
            onClick={() => setZoneFilter('all')}
          >
            All 41 years
          </button>
          {ZONES.map((zone) => (
            <button
              key={zone.id}
              type="button"
              className={zoneFilter === zone.id ? 'is-active' : ''}
              aria-pressed={zoneFilter === zone.id}
              onClick={() => setZoneFilter(zone.id)}
            >
              {zone.range}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`timeline-curated-toggle ${curatedOnly ? 'is-active' : ''}`}
          aria-pressed={curatedOnly}
          onClick={() => setCuratedOnly((value) => !value)}
        >
          {curatedOnly ? `Showing curated years (${artifacts.length})` : `Highlight curated (${artifacts.length})`}
        </button>
      </div>

      <div className="evidence-legend" aria-label="Evidence classification guide">
        {(['VERIFIED HISTORY', 'CURRENT RESEARCH', 'PLAUSIBLE SCENARIO', 'SPECULATIVE FUTURE', 'UNRESOLVED'] as const).map(
          (status) => (
            <span key={status} className="evidence-legend__item">
              <i aria-hidden="true">{EVIDENCE_META[status].symbol}</i>
              <span>{EVIDENCE_META[status].shortLabel}</span>
            </span>
          ),
        )}
      </div>

      {visibleZones.map((zone) => {
        const markers = annualMarkers.filter(
          (item) => item.zone === zone.id && (!curatedOnly || item.artifactIds.length > 0),
        )
        return (
          <section className={`annual-zone ${zone.motifClass}`} key={zone.id} aria-labelledby={`${sectionId}-${zone.id}`}>
            {zone.transitionNote && (
              <p className="annual-zone__transition" role="note">
                {zone.transitionNote}
              </p>
            )}
            <header className="annual-zone__head">
              <div>
                <span className="annual-zone__range">{zone.range}</span>
                <h3 id={`${sectionId}-${zone.id}`}>{zone.title}</h3>
              </div>
              <span className="annual-zone__count">{zone.countLabel}</span>
            </header>
            <p className="annual-zone__desc">{zone.description}</p>

            {markers.length > 0 ? (
              <div className="annual-years">
                {markers.map((item) => {
                  const firstArtifact = item.artifactIds[0] ? getArtifact(item.artifactIds[0]) : undefined
                  const hasExhibits = item.artifactIds.length > 0
                  const isViewed = item.artifactIds.some((id) => viewed.includes(id))
                  const isSelected = activeYear === item.year
                  const symbol = firstArtifact
                    ? EVIDENCE_META[firstArtifact.evidenceStatus ?? 'UNRESOLVED'].symbol
                    : '—'
                  return (
                    <button
                      key={item.year}
                      type="button"
                      className={[
                        'timeline-event',
                        'annual-year-btn',
                        hasExhibits ? 'has-exhibit' : 'is-empty',
                        firstArtifact?.speculative ? 'is-speculative' : '',
                        isSelected ? 'is-selected' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      aria-pressed={isSelected}
                      onClick={() => handleYearSelect(item.year)}
                      aria-label={`${item.year} (${zone.title}): ${
                        hasExhibits && firstArtifact
                          ? `${firstArtifact.title}, ${firstArtifact.evidenceStatus ?? 'UNRESOLVED'}`
                          : 'No exhibit curated yet'
                      }`}
                    >
                      <span className="annual-year-btn__num">{item.year}</span>
                      <span className="annual-year-btn__mark" aria-hidden="true">
                        {isViewed ? <Check size={11} strokeWidth={2.6} /> : symbol}
                      </span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="annual-zone__filtered-empty">
                No curated exhibits yet in {zone.range}. Turn off the curated filter to inspect all years in this horizon.
              </p>
            )}
          </section>
        )
      })}

      <AnnualSelection
        yearOverride={activeYear}
        onPickYear={(year) => handleYearSelect(year)}
        onVisitYear={(year) => selectYear(year)}
        onOpenArtifact={(id) => openArtifact(id)}
        showVisitAction={stayInPanel}
      />
    </div>
  )
}

export function AnnualSelection({
  yearOverride,
  onPickYear,
  onVisitYear,
  onOpenArtifact,
  showVisitAction = false,
}: {
  yearOverride?: number | null
  onPickYear?: (year: number) => void
  onVisitYear?: (year: number) => void
  onOpenArtifact?: (id: string) => void
  showVisitAction?: boolean
}) {
  const storeSelectedYear = useMuseumStore((state) => state.selectedYear)
  const storeOpenArtifact = useMuseumStore((state) => state.openArtifact)
  const storeSelectYear = useMuseumStore((state) => state.selectYear)
  const year = yearOverride !== undefined ? yearOverride : storeSelectedYear
  const marker = annualMarkers.find((item) => item.year === year)

  if (!marker) {
    return (
      <section className="annual-selection annual-selection--idle" aria-live="polite">
        <span className="annual-selection__kicker">Select any year · 2006–2046</span>
        <p>Choose an annual marker above to inspect curated exhibits, evidence labels, or open horizon notes.</p>
      </section>
    )
  }

  const zoneInfo = ZONES.find((z) => z.id === marker.zone)
  const { prev, next } = nearestExhibitYears(marker.year)
  const open = onOpenArtifact ?? storeOpenArtifact
  const pick = onPickYear ?? storeSelectYear
  const visit = onVisitYear ?? storeSelectYear

  return (
    <section className="annual-selection" aria-live="polite">
      <div className="annual-selection__head">
        <div>
          <span className="annual-selection__kicker">{zoneInfo?.title}</span>
          <h3>{marker.year}</h3>
        </div>
        {showVisitAction && (
          <button type="button" className="text-button" onClick={() => visit(marker.year)}>
            Focus year in Collection Walk <ArrowRight size={14} />
          </button>
        )}
      </div>

      {marker.artifactIds.length > 0 ? (
        <div className="annual-exhibits">
          {marker.artifactIds.map((id) => {
            const artifact = getArtifact(id)
            if (!artifact) return null
            return (
              <button
                key={id}
                type="button"
                className="annual-exhibit-card"
                onClick={() => open(id)}
              >
                <div className="annual-exhibit-card__body">
                  <EvidenceStatusBadge status={artifact.evidenceStatus} compact />
                  <strong>{artifact.title}</strong>
                  <p>{artifact.people}</p>
                </div>
                <span className="annual-exhibit-card__cta">
                  Inspect <ArrowRight size={15} />
                </span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="annual-selection__empty" role="status">
          <p>
            No exhibit has been curated for {marker.year} yet. Progress was never evenly distributed, and this museum
            does not invent milestones to fill a silence.
          </p>
          <div className="annual-selection__jumps">
            {prev !== null && (
              <button type="button" className="button button--ghost button--compact" onClick={() => pick(prev)}>
                Nearest earlier exhibit ({prev})
              </button>
            )}
            {next !== null && (
              <button type="button" className="button button--ghost button--compact" onClick={() => pick(next)}>
                Next curated exhibit ({next})
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
