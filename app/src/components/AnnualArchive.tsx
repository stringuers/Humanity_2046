import { useId } from 'react'
import { ArrowRight } from 'lucide-react'
import { annualMarkers } from '@/data/catalog'
import { getArtifact } from '@/data/artifacts'
import { useMuseumStore } from '@/store/museumStore'
import type { TimelineZone } from '@/types/museum'

const zones: { id: TimelineZone; title: string; description: string }[] = [
  { id: 'documented-period', title: '2006–2026 · The documented era', description: 'Historical exhibits carry their own evidence and sources.' },
  { id: 'research-and-scenarios', title: '2027–2036 · Research & scenarios', description: 'Possible paths from current research, never promised achievements.' },
  { id: 'speculative-horizon', title: '2037–2046 · Possible futures', description: 'Imaginative scenarios with substantial uncertainty.' },
]

export function AnnualArchive() {
  const selectedYear = useMuseumStore((state) => state.selectedYear)
  const selectYear = useMuseumStore((state) => state.selectYear)
  const sectionId = useId()
  return (
    <div className="annual-archive">
      {zones.map((zone) => (
        <section className="annual-zone" key={zone.id} aria-labelledby={`${sectionId}-${zone.id}`}>
          <h3 id={`${sectionId}-${zone.id}`}>{zone.title}</h3>
          <p>{zone.description}</p>
          <div className="annual-years">
            {annualMarkers.filter((item) => item.zone === zone.id).map((item) => (
              <button key={item.year} className={selectedYear === item.year ? 'is-selected' : ''} aria-pressed={selectedYear === item.year} onClick={() => selectYear(item.year)} aria-label={`Explore ${item.year}${item.artifactIds.length ? `, ${item.artifactIds.length} exhibit${item.artifactIds.length === 1 ? '' : 's'}` : ', no exhibit yet'}`}>
                {item.year}<span aria-hidden="true">{item.artifactIds.length ? '•' : '—'}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <AnnualSelection />
    </div>
  )
}

export function AnnualSelection() {
  const selectedYear = useMuseumStore((state) => state.selectedYear)
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const marker = annualMarkers.find((item) => item.year === selectedYear)
  if (!marker) return null
  return (
    <section className="annual-selection">
        <h3>{marker.year}</h3>
        {marker.artifactIds.length ? <div className="annual-exhibits">{marker.artifactIds.map((id) => {
          const artifact = getArtifact(id)
          return artifact ? <button key={id} onClick={() => openArtifact(id)}><span><strong>{artifact.title}</strong><small>{artifact.evidenceStatus ?? 'UNRESOLVED'}</small></span><ArrowRight size={17} /></button> : null
        })}</div> : <p role="status" aria-live="polite">No exhibit has been curated for this year yet. Choose another year or browse the collection. A navigable year is not a claim of an achievement.</p>}
      </section>
  )
}
